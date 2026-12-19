const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(require("path").join(__dirname, "public")));

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

// Backend Test
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "MCQ Website Backend Working!"
    });
});

// Get Random MCQ Questions for Test
app.get("/api/test-questions", async (req, res) => {
    try {
        const count = Number(req.query.count);

        if (![30, 50, 100].includes(count)) {
            return res.status(400).json({
                error: "Invalid test question count"
            });
        }

        const { data, error } = await supabase
            .from("questions")
            .select("id, question_text, option_a, option_b, option_c, option_d")
            .is("chapter_id", null);

        if (error) throw error;

        // Random Shuffle
        for (let i = data.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [data[i], data[j]] = [data[j], data[i]];
        }

        res.json(data.slice(0, count));

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Questions load failed"
        });
    }
});

// Submit MCQ Test
app.post("/api/submit-test", async (req, res) => {
    try {
        const answers = req.body.answers;

        if (!Array.isArray(answers)) {
            return res.status(400).json({
                error: "Invalid answers"
            });
        }

        const questionIds = [
            ...new Set(answers.map(item => Number(item.questionId)))
        ];

        if (
            questionIds.some(id => !Number.isInteger(id) || id <= 0) ||
            answers.some(item =>
                item.selectedOption !== null &&
                !["A", "B", "C", "D"].includes(item.selectedOption)
            )
        ) {
            return res.status(400).json({
                error: "Invalid submission data"
            });
        }

        const { data, error } = await supabase
            .from("questions")
            .select("id, correct_option, explanation")
            .in("id", questionIds);

        if (error) throw error;

        const answerMap = {};

        answers.forEach(item => {
            answerMap[item.questionId] = item.selectedOption;
        });

        let correct = 0;
        let wrong = 0;
        let unanswered = 0;

        const review = data.map(question => {
            const selected = answerMap[question.id] || null;

            if (!selected) {
                unanswered++;
            } else if (selected === question.correct_option) {
                correct++;
            } else {
                wrong++;
            }

            return {
                questionId: question.id,
                selectedOption: selected,
                correctOption: question.correct_option,
                explanation: question.explanation
            };
        });

        const total = data.length;

        const percentage = total > 0
            ? Math.round((correct / total) * 100)
            : 0;

        res.json({
            total,
            correct,
            wrong,
            unanswered,
            percentage,
            review
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Test submission failed"
        });
    }
});

// Get All Subjects
app.get("/api/subjects", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("subjects")
            .select("*")
            .order("id");

        if (error) throw error;

        res.json(data);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Subjects load failed"
        });
    }
});

// Get Chapters by Subject
app.get("/api/chapters/:subjectId", async (req, res) => {
    try {
        const { subjectId } = req.params;

        const { data, error } = await supabase
            .from("chapters")
            .select("*")
            .eq("subject_id", subjectId)
            .order("id");

        if (error) throw error;

        res.json(data);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Chapters load failed"
        });
    }
});

app.listen(PORT, () => {
    console.log(`MCQ Website running on port ${PORT}`);
});