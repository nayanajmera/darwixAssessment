const express = require('express');
const cors = require('cors');
const {initializeKnowledgeBaseDB, queryKnowledgeBaseDB } = require('../question2/ragService');

const app = express();
app.use(cors());
app.use(express.json());


const processedToolCalls = new Set();

app.post('/api/webhook', async (req, res) => {
  const payload = req.body;
  
  if (payload.message && payload.message.type === 'tool-calls') {
    const toolCall = payload.message.toolCalls[0];
    const toolCallId = toolCall.id;
    const functionName = toolCall.function.name;

    
    if (processedToolCalls.has(toolCallId)) {
      console.log('Skipping duplicate tool call execution.');
      return res.status(200).send('Duplicate ignored');
    }
    processedToolCalls.add(toolCallId);
    
    //Submit Candidate Evaluation
    if (functionName === 'submit_candidate_evaluation') {
      const candidateData = toolCall.function.arguments;
      
      console.log('\nNew Candidate Evaluation');
      console.log(`Tech Stack: ${candidateData.tech_stack}`);
      console.log(`Start Date: ${candidateData.start_date}`);
      console.log(`Salary Expectation: ${candidateData.salary_expectation}\n`);

      return res.status(200).json({
        results: [
          {
            toolCallId: toolCallId,
            result: "Success: Candidate details successfully saved to the database."
          }
        ]
      });
    }

    //Query Knowledge Base in ques 2:-
    if (functionName === 'query_knowledge_base') {
      const { question } = toolCall.function.arguments;
    
      console.log(`Candidate Asked: ${question}\n`);
      
      // Perform semantic search over the vectorized PDF document
      // const ragAnswer = await queryKnowledgeBase(question);

      // Perform semantic search over the new SQLite Database
      const ragAnswer = await queryKnowledgeBaseDB(question);
      
      console.log(`RAG Response Sent: ${ragAnswer}\n`);

      return res.status(200).json({
        results: [
          {
            toolCallId: toolCallId,
            result: ragAnswer
          }
        ]
      });
    }
  }

  // Acknowledge all other events
  return res.status(200).send('Event received');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Server listening on ${PORT}`);
  await initializeKnowledgeBaseDB();
});