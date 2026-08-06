// const fs = require('fs');
// const { PDFParse } = require('pdf-parse');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const embeddingModel = genAI.getGenerativeModel({ model: "gemini-embedding-001" });
const chatModel = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite" });


// let documentChunks = [];
// let documentEmbeddings = [];

// Calculate Cosine Similarity
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += (vecA[i] * vecB[i]);
        normA += (vecA[i] * vecA[i]);
        normB += (vecB[i] * vecB[i]);
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

//This was the code for knowledge base using PDF :-

// Load and Process the PDF using Gemini Embeddings
// async function initializeKnowledgeBase() {
//     try {
//         console.log("Loading company_policy.pdf...");
//         const dataBuffer = fs.readFileSync(path.join(__dirname, 'company_policy.pdf'));
//         const parser = new PDFParse({ data: dataBuffer });
//         const data = await parser.getText();
        
//         // Split text into simple paragraph chunks
//         documentChunks = data.text.split('\n\n').filter(chunk => chunk.trim().length > 10);
        
//         console.log(`Generated ${documentChunks.length} chunks. Creating embeddings via Gemini...`);
        
//         // Generate embeddings one by one to respect free-tier rate limits
//         for (const chunk of documentChunks) {
//             const result = await embeddingModel.embedContent(chunk);
//             documentEmbeddings.push(result.embedding.values);
//         }
//         // console.log(documentEmbeddings);
//         console.log("Knowledge Base successfully initialized in memory with Gemini.");
//     } catch (error) {
//         console.error("Error initializing knowledge base:", error.message);
//     }
// }

// // Search the Knowledge Base and Synthesize an Answer
// async function queryKnowledgeBase(question) {
//     // console.log("Question came in Query KB : ", question);
//     // console.log(documentEmbeddings);
//     if (documentEmbeddings.length === 0) {
//         return "I'm sorry, my knowledge base is currently offline.";
//     }

//     try {
//         // Embed the candidate's question
//         const questionEmbed = await embeddingModel.embedContent(question);
//         const questionVector = questionEmbed.embedding.values;

//         // Find the most relevant chunk
//         let bestScore = -1;
//         let bestChunk = "";

//         for (let i = 0; i < documentEmbeddings.length; i++) {
//             const score = cosineSimilarity(questionVector, documentEmbeddings[i]);
//             // console.log(documentChunks[i]);
//             if (score > bestScore) {
//                 bestScore = score;
//                 bestChunk = documentChunks[i];
//             }
//         }
//         // console.log("Best chunk : ", bestChunk);
//         // Synthesize a conversational response using the retrieved chunk
//         const prompt = `
//         You are an AI recruiter, Alex at Darwix AI. Answer the candidate's question strictly using the provided context. Do not hallucinate.
//         The context provided below will contain company's policies and company's name is Darwix AI. So answer accordingly.
//         Context: ${bestChunk}
        
//         Question: ${question}
//         `;

//         const result = await chatModel.generateContent(prompt);
//         return result.response.text();
        
//     } catch (error) {
//         console.error("Error querying Gemini:", error);
//         return "I am having trouble accessing my files right now, but I can note your question down.";
//     }
// }

// Initialize Database connection
let dbRecords = [];
async function initializeKnowledgeBaseDB() {
    try {
        const db = require('./db');
        await db.initDB();
        dbRecords = await db.getAllRecords();
        console.log(`Database initialized. Loaded ${dbRecords.length} records.`);
        // console.log(dbRecords);
    } catch (error) {
        console.error("Error initializing DB knowledge base:", error.message);
    }
}

// Search the Database-backed Knowledge Base
async function queryKnowledgeBaseDB(question) {
    if (dbRecords.length === 0) {
        return "I'm sorry, my knowledge base database is currently offline or empty.";
    }

    try {
        // Embed the candidate's question
        const questionEmbed = await embeddingModel.embedContent(question);
        const questionVector = questionEmbed.embedding.values;

        // Find the most relevant record
        let bestScore = -1;
        let bestRecord = null;
        for (let i = 0; i < dbRecords.length; i++) {
            const record = dbRecords[i];
            const score = cosineSimilarity(questionVector, record.embedding);
            if (score > bestScore) {
                bestScore = score;
                bestRecord = record;
            }
        }
        
        const context = `${bestRecord.title}\n${bestRecord.content}\nSource: ${bestRecord.source}`;
        // console.log(`Context selected for question : ${context}\n`);
        // Synthesize a conversational response using the retrieved record
        const prompt = `
        You are an AI recruiter at Darwix AI. Answer the candidate's question strictly using the provided context. Do not hallucinate.
        The context provided below will contain Darwix AI's company's policies and information from our structured database.
        
        Context: ${context}
        
        Question: ${question}
        `;

        const result = await chatModel.generateContent(prompt);
        return result.response.text();
        
    } catch (error) {
        console.error("Error querying Gemini with DB data:", error);
        return "I am having trouble accessing my database right now, but I can note your question down.";
    }
}

module.exports = { 
    initializeKnowledgeBaseDB,
    queryKnowledgeBaseDB
};