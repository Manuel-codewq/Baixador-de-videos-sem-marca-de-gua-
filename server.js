require('dotenv').config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const app = express();

// Configurações
const YT_DLP_PATH = process.env.YT_DLP_PATH || 'C:\\yt-dlp\\yt-dlp.exe';
const DOWNLOADS_DIR = path.join(__dirname, "downloads");
const PORT = process.env.PORT || 3000;

// Criar pasta de downloads se não existir
if (!fs.existsSync(DOWNLOADS_DIR)) {
    fs.mkdirSync(DOWNLOADS_DIR);
}

// Middlewares
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rotas
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/download", async (req, res) => {
    const { url } = req.body;
    
    if (!url || !url.match(/^(https?:\/\/)/i)) {
        return res.status(400).json({ 
            success: false, 
            error: "URL inválida. Use http:// ou https://" 
        });
    }

    try {
        const videoId = Date.now();
        const videoPath = path.join(DOWNLOADS_DIR, `video-${videoId}.mp4`);
        
        console.log(`Iniciando download: ${url}`);
        
        const command = `"${YT_DLP_PATH}" -f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" --no-check-certificate --merge-output-format mp4 -o "${videoPath}" "${url}"`;
        
        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.error("Erro no download:", stderr);
                return res.status(500).json({ 
                    success: false, 
                    error: "Falha ao baixar o vídeo",
                    details: stderr.toString() 
                });
            }

            console.log("Download concluído:", stdout);
            res.json({ 
                success: true, 
                downloadLink: `/download-file?id=${videoId}`,
                shareLink: `${req.protocol}://${req.get('host')}/share/${videoId}`
            });
        });

    } catch (error) {
        console.error("Erro inesperado:", error);
        res.status(500).json({ 
            success: false, 
            error: "Erro interno no servidor",
            details: error.message 
        });
    }
});

app.get("/download-file", (req, res) => {
    const videoId = req.query.id;
    const videoPath = path.join(DOWNLOADS_DIR, `video-${videoId}.mp4`);

    if (!fs.existsSync(videoPath)) {
        return res.status(404).json({ 
            success: false, 
            error: "Arquivo não encontrado ou já foi baixado" 
        });
    }

    res.download(videoPath, "video_sem_watermark.mp4", (err) => {
        if (err) console.error("Erro ao enviar arquivo:", err);
        try {
            fs.unlinkSync(videoPath);
        } catch (e) {
            console.error("Erro ao deletar arquivo:", e);
        }
    });
});

app.get("/share/:videoId", (req, res) => {
    const videoId = req.params.videoId;
    const videoInfo = {
        title: "Vídeo baixado via Downloader Pro",
        description: "Baixe vídeos sem marca d'água em alta qualidade",
        thumbnail: "/images/thumbnail.jpg",
        siteUrl: `${req.protocol}://${req.get('host')}`
    };

    res.send(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${videoInfo.title}</title>
            <meta property="og:title" content="${videoInfo.title}">
            <meta property="og:description" content="${videoInfo.description}">
            <meta property="og:image" content="${videoInfo.siteUrl}${videoInfo.thumbnail}">
            <meta property="og:url" content="${videoInfo.siteUrl}/share/${videoId}">
            <meta property="og:type" content="website">
            <meta name="twitter:card" content="summary_large_image">
            <style>
                body {
                    font-family: Arial, sans-serif;
                    text-align: center;
                    padding: 2rem;
                    background: #f5f7fa;
                }
                .container {
                    max-width: 600px;
                    margin: 0 auto;
                    background: white;
                    padding: 2rem;
                    border-radius: 10px;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                }
                .download-btn {
                    display: inline-block;
                    background: #4361ee;
                    color: white;
                    padding: 12px 24px;
                    border-radius: 5px;
                    text-decoration: none;
                    margin-top: 1rem;
                    font-weight: bold;
                }
                img {
                    max-width: 100%;
                    border-radius: 8px;
                    margin: 1rem 0;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>${videoInfo.title}</h1>
                <p>${videoInfo.description}</p>
                <img src="${videoInfo.thumbnail}" alt="Thumbnail">
                <div>
                    <a href="/download-file?id=${videoId}" class="download-btn">
                        Baixar Vídeo
                    </a>
                </div>
                <p style="margin-top: 2rem;">
                    <small>Este vídeo foi baixado usando <a href="${videoInfo.siteUrl}">Downloader Pro</a></small>
                </p>
            </div>
        </body>
        </html>
    `);
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
    console.log(`YT-DLP Path: ${YT_DLP_PATH}`);
});