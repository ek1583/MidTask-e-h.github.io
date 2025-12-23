const jsonData = {
    "levels": [
        { "id": 1, "title": "מי אנחנו ומה המטרה שלנו?", "img": "whoAREwe.jpg", "content": "היכרות עם המרכז, החזון והיעדים שמניעים את פעילותנו בתחום חינוך הסייבר" },
        { "id": 2, "title": "מבנה הארגון", "img": "Org Chart.jpg", "content": "סקירה קצרה של האגפים המרכזיים ותפקידיהם בארגון" },
        { "id": 3, "title": "תהליכי העבודה בארגון", "img": "procces.jpg", "content": "הצצה לתהליך הפיתוח, ההדרכה וההטמעה במערכות הארגון" },
        { "id": 4, "title": "כלים וטכנולוגיות עבודה", "img": "toolsANDtech.jpg", "content": "היכרות עם כלי העבודה העיקריים: LMS, מערכות פיתוח וניהול משימות" },
        { "id": 5, "title": "מדיניות אבטחת מידע", "img": "policy.jpg", "content": "כללי אבטחת מידע בסיסיים לשמירה על פרטיות ונתונים בארגון" },
        { "id": 6, "title": "כללי התנהלות בעבודה", "img": "Behavior.jpg", "content": "הנחיות לתקשורת, שיתוף פעולה ועבודה נכונה בארגון" },
        { "id": 7, "title": "יצירת קשר בתוך הארגון", "img": "contact.jpg", "content": "פרטי תמיכה, פניות ומשאבים זמינים לעובדים חדשים" }
    ]
};

let userResponses = {
    q1: 0,
    q2: 0,
    q3: 0,
    q4: ""
};

let isScormConnected = false;

document.addEventListener("DOMContentLoaded", function () {
    createItems(jsonData.levels);

    if (window.pipwerks && window.pipwerks.SCORM) {
        isScormConnected = pipwerks.SCORM.init();
        if (isScormConnected) {
            console.log("LMS Connection Established Successfully");
            const learnerName = pipwerks.SCORM.get("cmi.core.student_name");
            if (learnerName) {
                console.log("Learner Name: " + learnerName);
            }
        } else {
            console.warn("LMS Connection Failed");
        }
    } else {
        console.error("SCORM API Wrapper not found. Ensure the script is included in HTML.");
    }

    initDefaults();
});

window.addEventListener("beforeunload", function () {
    if (isScormConnected) {
        pipwerks.SCORM.save();
        pipwerks.SCORM.quit();
    }
});


function createItems(itemsList) {
    const itemsContainer = document.getElementById('itemsContainer');
    if (!itemsContainer) return;

    itemsContainer.innerHTML = '';
    itemsContainer.setAttribute("class", "row g-4");

    if (itemsList.length === 0) {
        itemsContainer.innerHTML = '<h4 class="text-center mt-5">לא נמצאו תוצאות התואמות את החיפוש</h4>';
        return;
    }

    itemsList.forEach(level => {
        const colDiv = document.createElement("div");
        colDiv.setAttribute("class", "col-12 col-md-6 col-lg-3");

        const myCard = document.createElement("div");
        myCard.setAttribute("class", "card h-100 shadow-sm border-0");
        myCard.style.backgroundColor = "#ffecd9";
        myCard.style.textAlign = "center";

        const myImg = document.createElement("img");
        myImg.setAttribute("src", `img/${level.img}`);
        myImg.setAttribute("class", "card-img-top");
        myImg.style.height = "200px";
        myImg.style.objectFit = "cover";

        const myCardBody = document.createElement("div");
        myCardBody.setAttribute("class", "card-body");

        const myCardTitle = document.createElement("h5");
        myCardTitle.setAttribute("class", "card-title fw-bold");
        myCardTitle.innerText = level.title;

        const myCardText = document.createElement("p");
        myCardText.setAttribute("class", "card-text");
        myCardText.innerText = level.content;

        myCardBody.appendChild(myCardTitle);
        myCardBody.appendChild(myCardText);
        myCard.appendChild(myImg);
        myCard.appendChild(myCardBody);
        colDiv.appendChild(myCard);
        itemsContainer.appendChild(colDiv);
    });
}

function filterItems() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filteredList = jsonData.levels.filter(item =>
        item.title.toLowerCase().includes(searchTerm) ||
        item.content.toLowerCase().includes(searchTerm)
    );
    createItems(filteredList);
}

function setRating(rating, questionId) {
    userResponses[questionId] = rating;
    const parent = document.getElementById(questionId);
    if (!parent) return;

    const stars = parent.querySelectorAll('span');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
    validateForm();
}

function initDefaults() {
    setRating(1, 'q1');
    setRating(1, 'q2');
    setRating(1, 'q3');
    validateForm();
}

function validateForm() {
    const textVal = document.getElementById('q4_text').value;
    const btn = document.getElementById('submitBtn');
    const errorMsg = document.getElementById('q4_error');

    if (textVal.trim() !== "") {
        errorMsg.classList.add('hide');
    }

    const isValid = userResponses.q1 > 0 && userResponses.q2 > 0 && userResponses.q3 > 0;
    btn.disabled = !isValid;
}

function sendInteractionsToLMS(interactions) {
    if (!isScormConnected) return;

    const scorm = pipwerks.SCORM;
    let i = parseInt(scorm.get("cmi.interactions._count") || "0", 10);
    if (!Number.isFinite(i)) i = 0;

    interactions.forEach((it) => {
        const base = `cmi.interactions.${i}`;
        scorm.set(`${base}.id`, it.id);
        scorm.set(`${base}.type`, it.type);
        scorm.set(`${base}.student_response`, it.student_response);
        scorm.set(`${base}.result`, it.result);
        i++;
    });
    scorm.save();
}

function submitToLMS() {
    const textVal = document.getElementById("q4_text").value;
    const errorMsg = document.getElementById("q4_error");

    if (textVal.trim() === "") {
        errorMsg.classList.remove("hide");
        return;
    }

    userResponses.q4 = textVal;

    if (isScormConnected) {
        const interactions = [
            { id: "Feedback_Q1_Quality", type: "numeric", student_response: userResponses.q1.toString(), result: "neutral" },
            { id: "Feedback_Q2_Navigation", type: "numeric", student_response: userResponses.q2.toString(), result: "neutral" },
            { id: "Feedback_Q3_Design", type: "numeric", student_response: userResponses.q3.toString(), result: "neutral" },
            { id: "Feedback_Q4_Comments", type: "fill-in", student_response: userResponses.q4.substring(0, 250), result: "neutral" }
        ];

        sendInteractionsToLMS(interactions);

        pipwerks.SCORM.set("cmi.core.score.raw", "100");
        pipwerks.SCORM.set("cmi.core.score.min", "0");
        pipwerks.SCORM.set("cmi.core.score.max", "100");
        pipwerks.SCORM.set("cmi.core.lesson_status", "passed");
        pipwerks.SCORM.save();
    } else {
        console.log("Simulated Data Transfer:", userResponses);
    }

    document.getElementById('thankYouMsg').classList.remove('hide');
    document.getElementById('q4_text').value = "";

    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
}