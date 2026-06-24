require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Main Chat Route
app.post("/chat", async (req, res) => {
    try {
        const userMessage = req.body.message;

        // Call Gemini API
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: userMessage }] }]
                })
            }
        );

        const data = await response.json();

        // Check for API errors
        if (data.error) {
            console.error("Gemini API Error:", data.error);
            return res.json({ 
                response: "⚠️ Gemini is currently busy. Please try again in a few seconds." 
            });
        }

        // Extract the text from Gemini's response structure
        if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
            const botResponse = data.candidates[0].content.parts[0].text;
            res.json({ response: botResponse });
        } else {
            res.json({ response: "⚠️ I received an empty response. Please try again." });
        }

    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ response: "Internal Server Error." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});