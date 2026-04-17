const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const audioJsonPath = path.join(__dirname, 'res', 'audio.json');
const audioDir = path.join(__dirname, 'res');

app.get('/api/audios', (req, res) => {
  try {
    const audioData = JSON.parse(fs.readFileSync(audioJsonPath, 'utf8'));
    const audios = Object.entries(audioData).map(([id, text]) => ({
      id: parseInt(id),
      text: text,
      url: `/audio/${id}.mp3`
    }));
    res.json(audios);
  } catch (error) {
    console.error('读取音频数据失败:', error);
    res.status(500).json({ error: '读取音频数据失败' });
  }
});

app.get('/audio/:id.mp3', (req, res) => {
  const audioPath = path.join(audioDir, `${req.params.id}.mp3`);
  
  fs.stat(audioPath, (err, stat) => {
    if (err) {
      return res.status(404).json({ error: '音频文件不存在' });
    }

    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(audioPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'audio/mpeg',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': stat.size,
        'Content-Type': 'audio/mpeg',
      };
      res.writeHead(200, head);
      fs.createReadStream(audioPath).pipe(res);
    }
  });
});

app.listen(PORT, () => {
  console.log(`广告语播放器服务已启动: http://localhost:${PORT}`);
});
