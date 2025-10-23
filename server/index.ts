import express from 'express';

const app = express();
const PORT = 5000;

app.get('/', (req, res) => {
  res.send('Survey Junkie Bot - Use npm run surveyjunkie:bot to run the bot');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log('To run the Survey Junkie bot, use: npm run surveyjunkie:bot');
});
