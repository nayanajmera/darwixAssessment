const axios = require('axios');
const crypto = require('crypto');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('./db');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Model for AI-powered extraction
const extractionModel = genAI.getGenerativeModel({
    model: 'gemini-3.1-flash-lite', 
    generationConfig: {
        responseMimeType: 'application/json',
    },
});

const embeddingModel = genAI.getGenerativeModel({ model: 'gemini-embedding-001' });

// The website address to scrape. Replace with the actual URL to scrape.
const WEBSITE_URL = 'http://localhost:8000/dummy_site.html';

async function extractWithAI(html) {
    const prompt = `
You are an expert web scraper and data extractor. You will receive the raw HTML of a webpage.
Your task is to identify all distinct knowledge sections, articles, topics, or informational blocks on the page,
and extract structured data from each one.

For EACH knowledge section, extract the following fields:
- "title": A concise title or heading for the section (string)
- "content": The main body text of the section, cleaned of HTML tags (string)
- "category": A short snake_case category label that best describes the topic
  (e.g. "company_policy", "faq", "pricing", "technical_docs", "hr", "legal", "general").
  If the HTML explicitly mentions a category, use that. Otherwise, infer it from context.
- "version": A version string if mentioned (e.g. "1.0", "2.1"). Default to "1.0" if not found.
- "pii": boolean — true ONLY if the section contains Personally Identifiable Information
  (names, emails, phone numbers, addresses, SSNs, etc.). Otherwise false.

Return a JSON object with a single key "records" containing an array of the extracted objects.
Do NOT include sections that are purely navigation, headers, footers, ads, or boilerplate with no real content.

HTML:
\`\`\`html
${html}
\`\`\`

Return ONLY valid JSON, no explanation.
`;

    const result = await extractionModel.generateContent(prompt);
    const text = result.response.text();

    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.records)) {
        throw new Error('Gemini response did not contain a "records" array.');
    }

    return parsed.records;
}

async function scrapeAndStore() {
    try {
        await db.initDB();

        console.log(`Fetching data from ${WEBSITE_URL}...`);
        const response = await axios.get(WEBSITE_URL);
        const html = response.data;

        console.log('Sending HTML to Gemini AI for intelligent extraction...');
        const records = await extractWithAI(html);
        console.log(`Gemini extracted ${records.length} knowledge record(s).`);

        for (const item of records) {
            const title = (item.title || '').trim();
            const content = (item.content || '').replace(/\s+/g, ' ').trim();
            const category = item.category || 'general';
            const version = String(item.version || '1.0');
            const pii = Boolean(item.pii);

            if (content.length < 10) continue; // Skip too-short content

            const record_id = `kb_site_${crypto.randomUUID()}`;

            // Generate embedding for the chunk
            const chunkText = `${title}\n${content}`;
            const embedResult = await embeddingModel.embedContent(chunkText);
            const embedding = embedResult.embedding.values;

            const record = {
                record_id,
                title,
                content,
                category,
                source: WEBSITE_URL,
                version,
                pii,
                embedding,
            };

            await db.insertRecord(record);
            // console.log(record);
        }

        console.log('\nScraping and DB population completed successfully!');
    } catch (error) {
        console.error('Error during scraping:', error);
    }
}

scrapeAndStore();