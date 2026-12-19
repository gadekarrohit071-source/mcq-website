




// MCQ Online Test System

let testQuestions = [];
let currentQuestion = 0;
let userAnswers = {};

const startTestBtn = document.getElementById("startTestBtn");
const testInfo = document.getElementById("testInfo");
const quizBox = document.getElementById("quizBox");
const questionNumber = document.getElementById("questionNumber");
const questionText = document.getElementById("questionText");
const optionsList = document.getElementById("optionsList");

const previousBtn = document.getElementById("previousBtn");
const nextBtn = document.getElementById("nextBtn");
const submitBtn = document.getElementById("submitBtn");

const resultBox = document.getElementById("resultBox");
const resultDetails = document.getElementById("resultDetails");
const timerDisplay = document.getElementById("timerDisplay");

let timerInterval = null;
let remainingSeconds = 0;
let isSubmitting = false;
// Start Test
// Start Test - 30, 50 or 100 Questions
const testSizeButtons = document.querySelectorAll(".test-size-btn");

testSizeButtons.forEach(button => {

    button.addEventListener("click", async () => {

        try {
            const count = button.dataset.count;

            testSizeButtons.forEach(btn => {
                btn.disabled = true;
                btn.textContent = "Loading...";
            });

            const response = await fetch(`/api/test-questions?count=${count}`);

            if (!response.ok) {
                throw new Error("Questions load failed");
            }

            testQuestions = await response.json();

            if (testQuestions.length === 0) {
                alert("No questions available!");
                throw new Error("No questions found");
            }

            currentQuestion = 0;
            userAnswers = {};

            testInfo.style.display = "none";
            quizBox.style.display = "block";

            showQuestion();
            startTimer(count);
        } catch (error) {
            console.error(error);
            alert("Questions load failed!");

            testSizeButtons.forEach((btn, index) => {
                btn.disabled = false;
                btn.textContent = "Start Test";
            });
        }

    });

});
// Start Test Timer
function startTimer(count) {

    clearInterval(timerInterval);

    if (count == 30) {
    remainingSeconds = 30 * 60;
} else if (count == 50) {
    remainingSeconds = 50 * 60;
} else if (count == 100) {
    remainingSeconds = 90 * 60;
}
    updateTimerDisplay();

    timerInterval = setInterval(() => {

        remainingSeconds--;

        updateTimerDisplay();

        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            alert("वेळ संपली! तुमची टेस्ट Submit होत आहे.");
            submitTest(true);
        }

    }, 1000);
}

// Update Timer Display
function updateTimerDisplay() {

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    timerDisplay.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}
// Show Question
function showQuestion() {
    const question = testQuestions[currentQuestion];

    questionNumber.textContent =
        `Question ${currentQuestion + 1} / ${testQuestions.length}`;

    questionText.textContent = question.question_text;

    optionsList.innerHTML = "";

    const options = {
        A: question.option_a,
        B: question.option_b,
        C: question.option_c,
        D: question.option_d
    };

    Object.entries(options).forEach(([key, value]) => {
        const label = document.createElement("label");
        label.className = "option-label";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "answer";
        radio.value = key;

        if (userAnswers[question.id] === key) {
            radio.checked = true;
        }

        radio.addEventListener("change", () => {
            userAnswers[question.id] = key;
        });

        label.appendChild(radio);
        label.appendChild(document.createTextNode(key + ". " + value));

        optionsList.appendChild(label);
    });

    previousBtn.disabled = currentQuestion === 0;

    nextBtn.style.display =
        currentQuestion === testQuestions.length - 1
            ? "none"
            : "inline-block";
}

// Previous Question
previousBtn.addEventListener("click", () => {
    if (currentQuestion > 0) {
        currentQuestion--;
        showQuestion();
    }
});

// Next Question
nextBtn.addEventListener("click", () => {
    if (currentQuestion < testQuestions.length - 1) {
        currentQuestion++;
        showQuestion();
    }
});
// Submit Test
async function submitTest(autoSubmit = false) {

    if (isSubmitting) return;

    if (!autoSubmit) {
        const confirmSubmit = confirm(
            "Are you sure you want to submit the test?"
        );

        if (!confirmSubmit) return;
    }

    isSubmitting = true;
    clearInterval(timerInterval);

    try {

        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";

        const answers = testQuestions.map(question => ({
            questionId: question.id,
            selectedOption: userAnswers[question.id] || null
        }));

        const response = await fetch("/api/submit-test", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ answers })
        });

        if (!response.ok) {
            throw new Error("Test submission failed");
        }

        const result = await response.json();

        quizBox.style.display = "none";
        resultBox.style.display = "block";

        resultDetails.innerHTML = `
            <p>Total Questions: ${result.total}</p>
            <p>Correct Answers: ${result.correct}</p>
            <p>Wrong Answers: ${result.wrong}</p>
            <p>Unanswered: ${result.unanswered}</p>
            <h3>Your Score: ${result.correct} / ${result.total}</h3>
            <h3>Percentage: ${result.percentage}%</h3>
            <hr>
            <h3>Answer Review</h3>
        `;

        result.review.forEach((item, index) => {
            resultDetails.innerHTML += `
                <div style="text-align:left; margin:20px 0;">
                    <h4>Question ${index + 1}</h4>
                    <p>Your Answer: ${item.selectedOption || "Not Answered"}</p>
                    <p>Correct Answer: ${item.correctOption}</p>
                    <p>Explanation: ${item.explanation || "Not available"}</p>
                </div>
                <hr>
            `;
        });

    } catch (error) {

        console.error(error);
        alert("Test submission failed!");

        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Test";
    }
}

// Submit Button Click
submitBtn.addEventListener("click", () => {
    submitTest(false);
});