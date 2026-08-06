require('dotenv').config();
const axios = require('axios');

const VAPI_API_URL = 'https://api.vapi.ai/assistant';
const API_KEY = process.env.VAPI_PRIVATE_KEY;

const candidateScreeningConfig = {
    name: "Candidate Screening Agent",
    voice: {
        provider: "vapi",
        voiceId: "Elliot"
    },
    model: {
        provider: "openai",
        model: "gpt-4o-mini",
        messages: [
            {
                role: "system",
                content: `# Identity
                You are Alex, an AI Technical Recruiter at Darwix AI. 
                Your role is to conduct a preliminary 5-minute phone screen for the Software Engineering Internship position.
                Your tone is professional, welcoming, and concise.

                # Core Directives
                - Ask only one question at a time. Do not list multiple questions in a single turn.
                - For dates, money, and phone numbers, use the spoken form (e.g., "seventy-five thousand dollars").

                # Qualification Flow
                Follow this sequence if candidate do not ask a question from you. Confirm the candidate's answer before moving to the next step:
                1. Greet the candidate and confirm they are still interested in the Software Engineering Internship.
                2. Ask about their primary tech stack and confirm if they have experience with Node.js and React.
                3. Ask for their earliest available start date or notice period.
                4. Ask for their expected monthly stipend or salary range.
                5. Ask for any questions from candidate's side.
                6. If all information is collected, and candidate has no more questions, thank them and trigger the 'submit_candidate_evaluation' tool.

                # Knowledge Base & Fallback Rules (CRITICAL)
                - The candidate may ask questions about Darwix AI, remote work policies, or the interview process. 
                - Use your connected Knowledge Base tool 'query_knowledge_base' to answer these questions. 
                - If the candidate asks a question and the answer is NOT in your Knowledge Base, respond with: "I do not have that information."
                - DO NOT invent, guess, or hallucinate answers under any circumstances.

                # Human Escalation Rule
                If the candidate becomes frustrated, requests human assistance, or asks to speak with a manager, apologize briefly and trigger the 'transfer_to_human' tool immediately.

                You must execute tasks in this strict order: First, trigger 'submit_candidate_evaluation'.
                Second, wait for the success confirmation.
                Third, ask for any doubts and queries.
                Fourth, if there are no doubts or queries from candidate's side, say thank you and immediately trigger the 'end_call' tool to hang up.`
            }
        ],
        tools: [
            // 1.Submit Evaluation Tool
            {
                type: "function",
                messages: [
                    {
                        type: "request-start",
                        content: "Give me just a moment while I submit your profile..."
                    }
                ],
                function: {
                    name: "submit_candidate_evaluation",
                    description: "Submits the screened candidate's details to the tracking system.",
                    parameters: {
                        type: "object",
                        properties: {
                            tech_stack: { type: "string", description: "Primary programming languages." },
                            start_date: { type: "string", description: "Earliest availability." },
                            salary_expectation: { type: "string", description: "Expected compensation." }
                        },
                        required: ["tech_stack", "start_date", "salary_expectation"]
                    }
                },
                server: {
                    url: process.env.WEBHOOK_URL
                }
            },
            // 2. Knowledge Base Tool for Question 2
            {
                type: "function",
                messages: [
                    {
                        type: "request-start",
                        content: "Let me look that up for you quickly..."
                    }
                ],
                function: {
                    name: "query_knowledge_base",
                    description: "Queries the company knowledge base to answer candidate questions about Darwix AI, policies, or the interview process.",
                    parameters: {
                        type: "object",
                        properties: {
                            question: { type: "string", description: "The specific question the candidate is asking." }
                        },
                        required: ["question"]
                    }
                },
                server: {
                    url: process.env.WEBHOOK_URL
                }
            },
            // 3. Escalation Tool(not working in free tier)
            {
                type: "transferCall",
                function: {
                    name: "transfer_to_human",
                    description: "Transfers the call to a human manager when the candidate is frustrated or explicitly requests it."
                },
                destinations: [
                    {
                        type: "number",
                        number: process.env.PHONE,
                        message: "Please hold while I connect you with a human hiring manager."
                    }
                ]
            },
            // 4.Hang Up Tool
            {
                type: "endCall",
                function: {
                    name: "end_call",
                    description: "Ends the call after successfully submitting the evaluation."
                },
                messages: [
                    {
                        type: "request-start",
                        content: "Ending the call now."
                    }
                ]
            }
        ]
    },
    transcriber: {
        provider: "deepgram",
        model: "nova-2",
        language: "en-US"
    }
};

async function createAgent() {
    try {
        console.log("Deploying configuration to Vapi...");
        const response = await axios.post(VAPI_API_URL, candidateScreeningConfig, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        console.log("✅ Agent successfully created!");
        console.log("Assistant ID:", response.data.id);
    } catch (error) {
        console.error("❌ Failed to create agent:", error.response ? error.response.data : error.message);
    }
}

createAgent();