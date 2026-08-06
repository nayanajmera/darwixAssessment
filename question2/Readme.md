## RAG implementation for question1 is implemented here in question2's ragService.js

## To scrape the data out of a website, just paste website's URL in scraper.js and run 'node scraper.js' and the scrapped data will be structured and saved in knowledge_base.db

## That's how we populate knowledge_base.db for question1, then just look up this database for every user question that comes through queryKnowledgeBaseDB() function

## Gemini API key is required for this scrapping and searching and anawering to user's queries. So add API key in .env file like GEMINI_API_KEY=your_api_key_here