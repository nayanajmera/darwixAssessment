# Overview
This repository contains the backend infrastructure and deployment configuration for an AI-powered technical recruiter. The agent is capable of autonomous inbound candidate screening, real-time data extraction, intelligent fallback routing (human escalation), and context-aware session termination.
## Note : Physical call forwarding via transferCall is fully configured in code, but network routing is restricted by Vapi's trial-tier outbound dialing policies.

The architecture relies on Node.js and Express to broker real-time webhook events from the Vapi AI telephony layer. The deployment is fully managed via an Infrastructure-as-Code (IaC) script, ensuring no hardcoded credentials or manual dashboard configurations are required.

# Architecture & Features
Real-Time Data Extraction: Captures a candidate's tech stack, start date, and salary expectations via the submit_candidate_evaluation tool.

Infrastructure-as-Code (IaC): The setup-agent.js script dynamically builds the agent's LLM prompt, voice settings, and custom tools directly via the Vapi REST API.

Autonomous Lifecycle Management: Automatically triggers an end_call tool when the evaluation is successfully logged.

Human Escalation: Triggers the transfer_to_human action to route the call to a real hiring manager if a candidate expresses frustration.

Knowledge Base Ready: Pre-configured query_knowledge_base webhook route prepared for vector/RAG integration (Question 2).

# Prerequisites
Before running this project, ensure you have the following installed. All prerequisites are free to use:

    1. Node.js (v18 or higher)
    2. npm (Node Package Manager)
    3. Ngrok (for local tunneling and exposing the webhook endpoint)
    4. A Vapi AI account and Private API Key (FREE to use).
    5. Gemini API Key(optional, for asking knowledge based questions and scraping the given URL's content to make a knowledge base.)

# Steps to use
1. run 'npm install'.
2. Also install the packages for 'question2' by running 'npm install' in folder 'question2'.
3. If possible, also set up Gemini API Key for asking questions from the agent.
4. Create a .env file and populate it with the following keys:
    1. Vapi Private API key
    2. Local Server Webhook (ngrok URL). To get this, run 'npx ngrok http 3000' and do necessary steps to register to ngrok and then just paste the forwarding url you get.
    3. Phone number for escalation. Note : This won't work until Vapi trial account is upgraded to a paid account.
5. Open Vapi AI dashboard.

6. run 'node setup-agent.js'. This will create an agent with required tools or functions.
7. Now, run 'node server.js'. This will start the server on your localhost on port 3000.
8. Now, run 'npx ngrok http 3000'. This will expose your port 3000 on internet.

9. Your backend is now up and running and Vapi can now connect to your backend server through ngrok URL.
10. Make sure you put the ngrok URL correctly in the .env file after running 'npx ngrok http 3000'. It is same every time you run it.
11. Now, go to Vapi AI dashboard and click on call button to start the call.
12. Now, answer the questions asked by AI. And to evaluate AI on basis of knowledge base retrieval, ask questions like "What is the company's policy on remote work?". Note that the agent will answer based on the 'knowledge_base.db' generated in 'question2' folder.
13. To generate new db for a website, open 'question2' folder and make changes in 'WEBSITE_URL' variable in 'scraper.js' to your desired url. Then run 'node scraper.js'. This will generate a new 'knowledge_base.db' for the website. And the agent will answer based on the new 'knowledge_base.db'.

# Limitations
1. Not able to escalate call to human because of Vapi free tier limitations.
2. Only 10 credits in free tier for Vapi, which limits total talk time to 120 mins for a free account.

# Environment Variables

Create a .env file and populate it with the following keys:
1. Vapi Private API key
2. Local Server Webhook (ngrok URL)
3. Phone number to which the call will be made(not working in vapi's free trial)
4. GEMINI API KEY(optional, for using the rag service). Put it in 'question2' folder's '.env' file.
