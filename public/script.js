// Configuração inicial
document.addEventListener('DOMContentLoaded', function() {
    // Atualiza o ano no footer
    document.getElementById('year').textContent = new Date().getFullYear();
});

// Download de vídeo
document.getElementById("download-btn").addEventListener("click", async () => {
    const videoUrl = document.getElementById("video-url").value.trim();
    const resultDiv = document.getElementById("result");
    const downloadBtn = document.getElementById("download-btn");
    const shareSection = document.getElementById("share-section");

    if (!videoUrl) {
        showResult("⚠️ Por favor, insira um link válido!", "error");
        return;
    }

    // Desabilita o botão durante o processamento
    downloadBtn.disabled = true;
    showResult("🔍 Processando seu vídeo...", "loading");
    shareSection.style.display = "none";

    try {
        const response = await fetch("/download", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: videoUrl })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Erro desconhecido ao processar o vídeo");
        }

        if (data.success) {
            showResult(`
                ✅ Download pronto! 
                <a href="${data.downloadLink}" class="download-link" download>
                    <i class="fas fa-download"></i> Baixar Vídeo
                </a>
            `, "success");
            
            // Mostra seção de compartilhamento
            shareSection.style.display = "block";
            shareSection.innerHTML = `
                <h3>Compartilhar este vídeo</h3>
                <div class="share-buttons">
                    <button onclick="shareOn('whatsapp', '${data.shareLink}')" class="whatsapp">
                        <i class="fab fa-whatsapp"></i> WhatsApp
                    </button>
                    <button onclick="shareOn('facebook', '${data.shareLink}')" class="facebook">
                        <i class="fab fa-facebook"></i> Facebook
                    </button>
                    <button onclick="copyToClipboard('${data.shareLink}')" class="copy">
                        <i class="fas fa-copy"></i> Copiar Link
                    </button>
                </div>
                <input type="text" id="share-link" value="${data.shareLink}" readonly>
            `;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        showResult(`❌ Erro: ${error.message}`, "error");
    } finally {
        downloadBtn.disabled = false;
    }
});

// Funções auxiliares
function showResult(message, type) {
    const resultDiv = document.getElementById("result");
    
    if (type === "loading") {
        resultDiv.innerHTML = `
            <div class="result loading">
                <div class="spinner"></div>
                <p>${message}</p>
            </div>
        `;
    } else if (type === "success") {
        resultDiv.innerHTML = `
            <div class="result success">
                <i class="fas fa-check-circle"></i>
                <p>${message}</p>
            </div>
        `;
    } else {
        resultDiv.innerHTML = `
            <div class="result error">
                <i class="fas fa-times-circle"></i>
                <p>${message}</p>
            </div>
        `;
    }
}

// Compartilhamento
function shareOn(platform, url) {
    const encodedUrl = encodeURIComponent(url);
    const text = encodeURIComponent("Confira este vídeo baixado via Downloader Pro:");
    
    switch(platform) {
        case 'whatsapp':
            window.open(`https://wa.me/?text=${text}+${encodedUrl}`);
            break;
        case 'facebook':
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`);
            break;
        case 'twitter':
            window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodedUrl}`);
            break;
        default:
            copyToClipboard(url);
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text)
        .then(() => {
            alert("Link copiado com sucesso!");
        })
        .catch(err => {
            console.error("Erro ao copiar:", err);
            alert("Não foi possível copiar o link");
        });
}