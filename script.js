
const chatDisplay = document.getElementById("chat-display");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const welcomeScreen = document.getElementById("welcome-screen");
const historyContainer = document.getElementById("chat-history");


async function getGeminiResponse(message) {
    const response = await fetch("http://localhost:3000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
    });

    const data = await response.json();
    return data.response;
}


let expeditions = JSON.parse(localStorage.getItem("twincode_expeditions")) || [
    {
        title: "Welcome Expedition",
        messages: []
    }
];

let currentExpedition = 0;

function saveExpeditions() {
    localStorage.setItem("twincode_expeditions", JSON.stringify(expeditions));
}


function renderHistory() {
    historyContainer.innerHTML = "";

    expeditions.forEach((expedition, index) => {
        const item = document.createElement("div");
        item.classList.add("history-item");
        
        if (index === currentExpedition) {
            item.classList.add("active");
        }

        item.textContent = expedition.title;

        item.addEventListener("click", () => {
            loadExpedition(index);
        });

        historyContainer.appendChild(item);
    });
}

function loadExpedition(index) {
    currentExpedition = index;
    chatDisplay.innerHTML = "";

    renderHistory(); 

    if (expeditions[index].messages.length === 0) {
        chatDisplay.appendChild(welcomeScreen);
        welcomeScreen.style.display = "block";
        return;
    }

    welcomeScreen.style.display = "none";
    expeditions[index].messages.forEach(msg => {
        createMessage(msg.text, msg.sender);
    });
}


function createMessage(text, sender) {
    const row = document.createElement("div");
    row.classList.add("message-row", sender);

    const bubble = document.createElement("div");
    bubble.classList.add("message");

    const time = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit'
    });

    if (sender === "user") {
        bubble.classList.add("user-message");
        bubble.innerHTML = `
            <div>${text}</div>
            <div class="timestamp">${time}</div>
        `;
    } else {
        bubble.classList.add("bot-message");

        
        const formattedText = typeof marked !== 'undefined' ? marked.parse(text) : text;

        bubble.innerHTML = `
            <div class="ai-header">🤖 TwinCode</div>
            <div class="markdown-content">${formattedText}</div>
            <div class="timestamp">${time}</div>
        `;
    }

    row.appendChild(bubble);
    chatDisplay.appendChild(row);

    // Code highlighting
    if (sender === "bot" && typeof hljs !== 'undefined') {
        bubble.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightElement(block);
        });
    }

    chatDisplay.scrollTop = chatDisplay.scrollHeight;
}


function showTyping() {
    const row = document.createElement("div");
    row.classList.add("message-row", "bot");
    row.id = "typing-row";

    const bubble = document.createElement("div");
    bubble.classList.add("message", "bot-message");
    bubble.textContent = "● ● ●";

    row.appendChild(bubble);
    chatDisplay.appendChild(row);
    chatDisplay.scrollTop = chatDisplay.scrollHeight;
}

function removeTyping() {
    const typing = document.getElementById("typing-row");
    if (typing) typing.remove();
}


async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    
    if (expeditions[currentExpedition].title === "New Expedition") {
        expeditions[currentExpedition].title = text.substring(0, 25);
        renderHistory();
    }

    if (welcomeScreen) welcomeScreen.style.display = "none";

    // Add user message to UI and Storage
    createMessage(text, "user");
    expeditions[currentExpedition].messages.push({ text: text, sender: "user" });
    saveExpeditions();

    userInput.value = "";
    showTyping();

    try {
        const response = await getGeminiResponse(text);
        removeTyping();

        // Add bot response to UI and Storage
        createMessage(response, "bot");
        expeditions[currentExpedition].messages.push({ text: response, sender: "bot" });
        saveExpeditions();

    } catch (error) {
        removeTyping();
        createMessage("⚠️ TwinCode couldn't reach Gemini. Is the server running?", "bot");
        console.error(error);
    }
}


sendBtn.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", e => {
    if (e.key === "Enter") sendMessage();
});

const actionCards = document.querySelectorAll(".action-card");
actionCards.forEach(card => {
    card.addEventListener("click", () => {
        userInput.value = card.dataset.prompt;
        userInput.focus();
    });
});

const newExpeditionButton = document.getElementById("new-expedition");
if (newExpeditionButton) {
    newExpeditionButton.addEventListener("click", () => {
        expeditions.unshift({
            title: "New Expedition",
            messages: []
        });
        currentExpedition = 0;
        saveExpeditions();
        loadExpedition(0);
    });
}


renderHistory();
loadExpedition(currentExpedition);