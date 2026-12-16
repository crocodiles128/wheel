(function () {
  const displayChannel = typeof BroadcastChannel === 'function'
    ? new BroadcastChannel('omterra-v2-cs-display')
    : null;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  const spinButton = document.getElementById('spinButton');
  const openScreenButton = document.getElementById('openScreenButton');
  const soundToggleButton = document.getElementById('soundToggleButton');
  const resetButton = document.getElementById('resetButton');
  const numberCount = document.getElementById('numberCount');
  const historyList = document.getElementById('winnerHistory');
  const historyHeading = document.getElementById('historyHeading');
  const errorMessage = document.getElementById('raffleError');
  const lastWinner = document.getElementById('lastWinner');
  const screenStatus = document.getElementById('screenStatus');
  let state = null;
  let spinning = false;
  let lastNumber = null;
  let displayWindow = null;
  let displayReady = false;
  let displayAnimating = false;
  let pendingAnimations = 0;
  let resetting = false;
  let animationLockTimer = null;
  let audioContext = null;
  let masterGain = null;
  let soundEnabled = false;
  let tickTimer = null;

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
  }

  function clearError() {
    errorMessage.textContent = '';
    errorMessage.hidden = true;
  }

  function setSoundEnabled(enabled) {
    soundEnabled = enabled;
    soundToggleButton.setAttribute('aria-pressed', String(enabled));
    soundToggleButton.setAttribute('aria-label', enabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros');
    soundToggleButton.textContent = enabled ? 'Som ligado' : 'Som desligado';
  }

  function playTone(frequency, duration, options) {
    if (!soundEnabled || !audioContext || !masterGain) return;
    const settings = options || {};
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const peak = Math.min(settings.volume || 0.12, 0.24);

    oscillator.type = settings.type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    if (settings.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(settings.endFrequency, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function playStartSound() {
    playTone(440, 0.18, { endFrequency: 660, volume: 0.16, type: 'triangle' });
    window.setTimeout(() => playTone(660, 0.2, { endFrequency: 880, volume: 0.13 }), 90);
  }

  function playTick() {
    playTone(1180, 0.045, { endFrequency: 760, volume: 0.09, type: 'triangle' });
  }

  function playWinnerSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      window.setTimeout(() => playTone(frequency, 0.48, { volume: 0.16 }), index * 105);
    });
  }

  function startSpinSound(duration) {
    if (!soundEnabled) return;
    playStartSound();
    const startedAt = Date.now();

    function tick() {
      const elapsed = Date.now() - startedAt;
      if (!soundEnabled || elapsed >= duration - 350) return;
      playTick();
      const progress = elapsed / duration;
      tickTimer = window.setTimeout(tick, 65 + progress * 150);
    }

    tickTimer = window.setTimeout(tick, 140);
  }

  function stopSpinSound() {
    window.clearTimeout(tickTimer);
    tickTimer = null;
  }

  async function toggleSound() {
    if (!AudioContextConstructor) {
      soundToggleButton.disabled = true;
      soundToggleButton.textContent = 'Áudio indisponível';
      showError('Este navegador não oferece suporte a áudio.');
      return;
    }

    try {
      if (!audioContext) {
        audioContext = new AudioContextConstructor();
        masterGain = audioContext.createGain();
        masterGain.gain.value = 0.28;
        masterGain.connect(audioContext.destination);
      }
      await audioContext.resume();
      setSoundEnabled(!soundEnabled);
      if (soundEnabled) playTone(660, 0.18, { endFrequency: 880, volume: 0.16 });
      clearError();
    } catch {
      setSoundEnabled(false);
      showError('Não foi possível ativar o áudio neste navegador.');
    }
  }

  async function request(action, method) {
    let response;
    try {
      response = await fetch('roleta-api.php?action=' + encodeURIComponent(action), {
        method: method || 'GET',
        headers: { Accept: 'application/json' }
      });
    } catch {
      throw new Error('A API PHP do sorteio não respondeu. Abra o site por um servidor com PHP ativo, como o XAMPP, em vez da pré-visualização estática.');
    }

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Não foi possível acessar o sorteio.');
    return result;
  }

  function isValidState(value) {
    return value &&
      Array.isArray(value.available) &&
      Array.isArray(value.drawn) &&
      value.available.every(number => Number.isInteger(number) && number >= 1 && number <= 850);
  }

  function latestDrawnNumber(draws) {
    if (!draws.length) return null;
    const latest = draws[draws.length - 1];
    const number = typeof latest === 'number' ? latest : Number(latest.number);
    return Number.isInteger(number) && number >= 1 && number <= 850 ? number : null;
  }

  function updateHistory() {
    historyHeading.textContent = state.drawn.length
      ? 'Histórico de números sorteados (' + state.drawn.length + ')'
      : 'Histórico de números sorteados';
    historyList.replaceChildren();
    state.drawn.slice(-8).reverse().forEach(entry => {
      const number = typeof entry === 'number' ? entry : entry.number;
      const item = document.createElement('li');
      item.textContent = '#' + String(number).padStart(3, '0');
      historyList.appendChild(item);
    });
  }

  function updateScreenStatus() {
    if (!displayWindow || displayWindow.closed) {
      displayWindow = null;
      displayReady = false;
      screenStatus.textContent = 'Telão ainda não aberto';
      return;
    }
    screenStatus.textContent = displayReady ? 'Telão conectado' : 'Aguardando conexão do telão…';
  }

  function updateStatus() {
    if (!state) return;
    numberCount.textContent = state.available.length + ' números disponíveis';
    spinButton.disabled = spinning || resetting || state.available.length === 0;
    spinButton.textContent = spinning
      ? 'Sorteando número…'
      : resetting
        ? 'Resetando números…'
        : state.available.length
        ? 'Sortear número'
        : 'Todos os números já foram sorteados';
    resetButton.disabled = spinning || resetting || displayAnimating || state.drawn.length === 0;
    resetButton.textContent = resetting ? 'Resetando números…' : 'Resetar números';
    updateHistory();
  }

  function setDisplayAnimating(animating, duration) {
    displayAnimating = animating;
    window.clearTimeout(animationLockTimer);
    if (animating) {
      animationLockTimer = window.setTimeout(() => {
        displayAnimating = false;
        pendingAnimations = 0;
        updateStatus();
      }, Math.max(1000, duration || 6800) + 3000);
    }
    updateStatus();
  }

  function sendStateToScreen() {
    if (!displayChannel || !state) return;
    displayChannel.postMessage({
      type: 'state',
      available: state.available,
      lastNumber: lastNumber
    });
  }

  function openScreen() {
    if (!displayChannel) {
      showError('Este navegador não oferece suporte à comunicação com a janela do telão.');
      return;
    }
    if (displayWindow && !displayWindow.closed) {
      displayWindow.focus();
      displayChannel.postMessage({ type: 'ping' });
      return;
    }

    displayReady = false;
    displayWindow = window.open(
      'telao-v2.html',
      'omterra-v2-cs-display',
      'popup,width=1440,height=900,resizable=yes'
    );
    if (!displayWindow) {
      showError('O navegador bloqueou a janela. Permita pop-ups para abrir o telão CS.');
      updateScreenStatus();
      return;
    }
    clearError();
    updateScreenStatus();
    displayWindow.focus();
    displayChannel.postMessage({ type: 'ping' });
  }

  async function refreshState() {
    const response = await request('state');
    if (!isValidState(response.state)) {
      throw new Error('O servidor retornou um estado de sorteio inválido.');
    }
    if (spinning || resetting) return;
    state = response.state;
    const latest = latestDrawnNumber(state.drawn);
    if (latest !== lastNumber) {
      lastNumber = latest;
      lastWinner.textContent = latest === null ? '---' : '#' + String(latest).padStart(3, '0');
    }
    updateStatus();
    sendStateToScreen();
    clearError();
  }

  openScreenButton.addEventListener('click', openScreen);
  soundToggleButton.addEventListener('click', toggleSound);

  if (!AudioContextConstructor) {
    soundToggleButton.disabled = true;
    soundToggleButton.textContent = 'Áudio indisponível';
  }

  if (displayChannel) {
    displayChannel.addEventListener('message', event => {
      if (event.data && event.data.type === 'ready') {
        displayReady = true;
        updateScreenStatus();
        sendStateToScreen();
      } else if (event.data && event.data.type === 'animation-start') {
        setDisplayAnimating(true, event.data.duration);
        startSpinSound(event.data.duration || 6800);
      } else if (event.data && event.data.type === 'animation-complete') {
        pendingAnimations = Math.max(0, pendingAnimations - 1);
        setDisplayAnimating(pendingAnimations > 0, 6800);
        stopSpinSound();
        if (soundEnabled) playWinnerSound();
      }
    });
  }

  resetButton.addEventListener('click', async () => {
    if (!state || spinning || resetting || displayAnimating || !state.drawn.length) return;
    const confirmed = window.confirm(
      'Resetar o sorteio? Todos os números já sorteados voltarão ao conjunto disponível e o histórico será apagado.'
    );
    if (!confirmed) return;

    clearError();
    resetting = true;
    updateStatus();
    try {
      const result = await request('reset', 'POST');
      if (
        !isValidState(result.state) ||
        result.state.available.length !== 850 ||
        result.state.drawn.length !== 0
      ) {
        throw new Error('O servidor retornou um estado inválido após o reset.');
      }
      state = result.state;
      lastNumber = null;
      lastWinner.textContent = '---';
      updateStatus();
      sendStateToScreen();
      clearError();
    } catch (error) {
      showError(error.message);
    } finally {
      resetting = false;
      updateStatus();
    }
  });

  spinButton.addEventListener('click', async () => {
    if (!state || spinning || state.available.length === 0) return;
    if (!displayWindow || displayWindow.closed) {
      displayReady = false;
      updateScreenStatus();
      showError('Abra o telão CS antes de sortear para exibir a animação.');
      return;
    }
    if (!displayReady) {
      showError('Aguarde a janela do telão terminar de carregar e tente novamente.');
      return;
    }

    clearError();
    spinning = true;
    updateStatus();

    try {
      const availableBeforeDraw = state.available.slice();
      const result = await request('draw', 'POST');
      if (
        !Number.isInteger(result.winner) ||
        !availableBeforeDraw.includes(result.winner) ||
        !isValidState(result.state) ||
        result.state.available.includes(result.winner)
      ) {
        throw new Error('O servidor retornou um resultado inválido.');
      }

      state = result.state;
      lastNumber = result.winner;
      lastWinner.textContent = '#' + String(lastNumber).padStart(3, '0');
      updateStatus();
      pendingAnimations++;
      setDisplayAnimating(true, 6800);
      displayChannel.postMessage({
        type: 'draw',
        winner: result.winner,
        decoys: availableBeforeDraw.filter(number => number !== result.winner)
      });
      if (!displayWindow || displayWindow.closed) {
        displayReady = false;
        updateScreenStatus();
        showError('O número foi sorteado, mas o telão foi fechado. Abra-o novamente para exibir o resultado.');
      }
    } catch (error) {
      showError(error.message);
    } finally {
      spinning = false;
      updateStatus();
    }
  });

  window.setInterval(updateScreenStatus, 1000);
  refreshState().catch(error => {
    spinButton.disabled = true;
    spinButton.textContent = 'Sorteio indisponível';
    numberCount.textContent = 'Não foi possível carregar os números';
    showError(error.message);
  });
  window.setInterval(() => {
    if (!spinning && !resetting) refreshState().catch(error => showError(error.message));
  }, 5000);
})();
