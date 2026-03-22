// Estado dos players Vimeo
const vimeoPlayers = {};
const vimeoStates = {};

// Inicializar players Vimeo quando a API estiver pronta
function initVimeoPlayers() {
    const introIframe = document.getElementById('intro-vimeo');
    const prayerIframe = document.getElementById('prayer-vimeo');

    if (introIframe) {
        vimeoPlayers.intro = new Vimeo.Player(introIframe);
        vimeoStates.intro = false;

        // Esconde o overlay automaticamente quando o vídeo recebe o play
        vimeoPlayers.intro.on('play', () => {
            document.getElementById('intro-overlay').style.opacity = '0';
            vimeoStates.intro = true;
        });

        // Mostra o overlay novamente se pausar
        vimeoPlayers.intro.on('pause', () => {
            document.getElementById('intro-overlay').style.opacity = '1';
            vimeoStates.intro = false;
        });
    }

    if (prayerIframe) {
        vimeoPlayers.prayer = new Vimeo.Player(prayerIframe);
        vimeoStates.prayer = false;

        vimeoPlayers.prayer.on('timeupdate', (data) => {
            const percent = (data.seconds / data.duration) * 100;
            if (progressBar) progressBar.style.width = `${percent}%`;
            if (timeCurrent) timeCurrent.textContent = formatTime(data.seconds);
            if (timeDuration) timeDuration.textContent = formatTime(data.duration);
        });

        // Esconde o overlay e atualiza a barra flutuante
        vimeoPlayers.prayer.on('play', () => {
            document.getElementById('prayer-overlay').style.opacity = '0';
            vimeoStates.prayer = true;
            isPlaying = true;
            updateUI(true);
        });

        // Mostra o overlay se pausar
        vimeoPlayers.prayer.on('pause', () => {
            document.getElementById('prayer-overlay').style.opacity = '1';
            vimeoStates.prayer = false;
            isPlaying = false;
            updateUI(false);
        });

        vimeoPlayers.prayer.on('ended', () => {
            document.getElementById('prayer-overlay').style.opacity = '1';
            vimeoStates.prayer = false;
            isPlaying = false;
            updateUI(false);
        });
    }
}

// Função global para toggle dos vídeos Vimeo (chamada pelo onclick no HTML)
function toggleVimeoVideo(id) {
    const player = vimeoPlayers[id];
    const overlay = document.getElementById(`${id}-overlay`);
    if (!player) return;

    if (vimeoStates[id]) {
        player.pause();
        vimeoStates[id] = false;
        if (overlay) overlay.style.opacity = '1';
    } else {
        // Nos telemóveis, o unmute tem de estar "agarrado" ao momento exato do play
        player.setVolume(1).then(function() {
            return player.setMuted(false);
        }).then(function() {
            return player.play();
        }).then(function() {
            // Garantia extra: força o som novamente após o vídeo estar a rodar
            player.setMuted(false);
            
            vimeoStates[id] = true;
            if (overlay) overlay.style.opacity = '0';
        }).catch(function(error) {
            console.log("Erro ao iniciar o vídeo no telemóvel:", error);
            // Fallback: se o navegador bloquear, tenta apenas dar play
            player.play();
            vimeoStates[id] = true;
            if (overlay) overlay.style.opacity = '0';
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const playerPlayBtn = document.getElementById('player-play-btn');
    const canvas = document.getElementById('audio-visualizer');
    const ctx = canvas.getContext('2d');
    const canvasMain = document.getElementById('audio-visualizer-main');
    const ctxMain = canvasMain.getContext('2d');
    const playerBar = document.querySelector('.player-bar');

    // UI Elements
    const togglePrayerBtn = document.getElementById('toggle-prayer');
    const prayerContent = document.getElementById('prayer-text-container');
    const tarotBtn = document.getElementById('open-tarot-offer');
    const tarotModal = document.getElementById('tarot-modal');
    const closeTarotModal = document.getElementById('close-tarot-modal');

    // Tornar variaveis acessiveis globalmente
    window.progressBar = document.getElementById('audio-progress');
    window.timeCurrent = document.querySelector('.time-current');
    window.timeDuration = document.querySelector('.time-duration');
    window.isPlaying = false;

    // Inicializar players Vimeo
    initVimeoPlayers();

    // Start Visualizer immediately
    drawVisualizer();

    // 1. Prayer Accordion Toggle
    togglePrayerBtn.addEventListener('click', () => {
        togglePrayerBtn.classList.toggle('active');
        prayerContent.classList.toggle('open');
    });

    // 2. Tarot Modal Controls
    tarotBtn.addEventListener('click', () => {
        tarotModal.classList.add('active');
    });

    closeTarotModal.addEventListener('click', () => {
        tarotModal.classList.remove('active');
    });

    tarotModal.addEventListener('click', (e) => {
        if (e.target === tarotModal) {
            tarotModal.classList.remove('active');
        }
    });

    // 3. Player Bar - controla o video de oracao (prayer)
    window.updateUI = function(playing) {
        isPlaying = playing;
        const prayerContainer = document.getElementById('prayer-text');
        if (playing) {
            playerPlayBtn.innerHTML = '<i class="fas fa-pause"></i>';
            playerBar.classList.add('playing');
            if (prayerContainer) prayerContainer.classList.add('playing-state');
        } else {
            playerPlayBtn.innerHTML = '<i class="fas fa-play"></i>';
            playerBar.classList.remove('playing');
            if (prayerContainer) prayerContainer.classList.remove('playing-state');
        }
    };

    playerPlayBtn.addEventListener('click', () => {
        toggleVimeoVideo('prayer');
    });

    window.formatTime = function(seconds) {
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return `${min}:${sec < 10 ? '0' : ''}${sec}`;
    };

    // Click na progress bar para seek
    document.querySelector('.progress-bar').addEventListener('click', (e) => {
        const player = vimeoPlayers.prayer;
        if (!player) return;
        const width = e.currentTarget.clientWidth;
        const clickX = e.offsetX;
        player.getDuration().then((duration) => {
            player.setCurrentTime((clickX / width) * duration);
        });
    });

    // 4. Simulated Visualizer Logic
    function drawVisualizer() {
        const bufferLength = 64;
        const dataArray = new Uint8Array(bufferLength);

        function renderFrame() {
            requestAnimationFrame(renderFrame);

            if (isPlaying) {
                const time = Date.now() / 1000;
                const heartbeat = Math.pow(Math.sin(time * 2), 4) * 100;

                for (let i = 0; i < bufferLength; i++) {
                    const freq = Math.sin(time * (1 + i / 10)) * 50;
                    const noise = Math.random() * 30;
                    dataArray[i] = 40 + heartbeat + freq + noise;

                    if (i > bufferLength / 2) {
                        dataArray[i] *= (1 - (i - bufferLength / 2) / (bufferLength / 2));
                    }
                }
            } else {
                dataArray.fill(0);
            }

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctxMain.clearRect(0, 0, canvasMain.width, canvasMain.height);

            const barWidth = (canvas.width / bufferLength) * 2.5;
            const barWidthMain = (canvasMain.width / bufferLength) * 2.5;
            let barHeight;
            let barHeightMain;
            let x = 0;
            let xMain = 0;

            for (let i = 0; i < bufferLength; i++) {
                barHeight = dataArray[i] / 4;
                barHeightMain = (dataArray[i] / 255) * canvasMain.height;

                const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
                gradient.addColorStop(0, '#ff0080');
                gradient.addColorStop(1, '#7000ff');
                ctx.fillStyle = gradient;
                ctx.fillRect(x, (canvas.height - barHeight) / 2, barWidth, barHeight);
                x += barWidth + 1;

                const gradientMain = ctxMain.createLinearGradient(0, canvasMain.height, 0, 0);
                gradientMain.addColorStop(0, '#ff0080');
                gradientMain.addColorStop(0.5, '#ffd700');
                gradientMain.addColorStop(1, '#7000ff');
                ctxMain.fillStyle = gradientMain;
                ctxMain.fillRect(xMain, canvasMain.height - barHeightMain, barWidthMain - 2, barHeightMain);
                xMain += barWidthMain;
            }
        }
        renderFrame();
    }

    // Responsive Canvas
    function resizeCanvas() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 30;
        canvasMain.width = canvasMain.parentElement.clientWidth;
        canvasMain.height = 100;
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // 5. Dopamine Effect: Particles
    document.addEventListener('click', (e) => {
        if (e.target.closest('.play-circle') || e.target.closest('.bonus-btn')) {
            createParticles(e.clientX, e.clientY);
        }
    });

    function createParticles(x, y) {
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement('div');
            particle.className = 'floating-particle';
            particle.innerHTML = Math.random() > 0.5 ? '\u2764\uFE0F' : '\u2728';

            const size = Math.random() * 20 + 15;
            particle.style.fontSize = `${size}px`;
            particle.style.left = `${x}px`;
            particle.style.top = `${y}px`;

            const destinationX = (Math.random() - 0.5) * 400;
            const destinationY = (Math.random() - 0.5) * 400;

            particle.style.setProperty('--x', `${destinationX}px`);
            particle.style.setProperty('--y', `${destinationY}px`);

            document.body.appendChild(particle);

            setTimeout(() => { particle.remove(); }, 1500);
        }
    }
});
