const {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL
} = solanaWeb3;

const TOKEN_MINT = window.VLTN.tokenMint;
const MERCHANT_WALLET = window.VLTN.merchantWallet;
const PRICE_SOL = 0.001;

const connection = new solanaWeb3.Connection(window.VLTN.rpcUrl);

let walletPublicKey = null;

const connectBtn = document.getElementById("connectBtn");
const disconnectBtn = document.getElementById("disconnectBtn");
const infoDiv = document.getElementById("info");

function isMobile() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function setInfoText(text, color) {
  if (!infoDiv) return;
  const p = document.createElement('p');
  p.textContent = text;
  if (color) p.style.color = color;
  infoDiv.appendChild(p);
}

function clearInfo() {
  if (!infoDiv) return;
  while (infoDiv.firstChild) infoDiv.removeChild(infoDiv.firstChild);
}

async function connectPhantom() {
  if (isMobile()) {
    const dappUrl = encodeURIComponent(window.location.href);
    const redirectLink = `https://phantom.app/ul/v1/connect?app_url=${dappUrl}`;
    window.location.href = redirectLink;
    return;
  }

  let provider = null;
  if (window.phantom?.solana?.isPhantom) provider = window.phantom.solana;
  else if (window.solana?.isPhantom) provider = window.solana;

  if (!provider) {
    Swal.fire({
      title: 'Phantom not detected',
      text: 'Install the Phantom extension to continue',
      icon: 'warning',
      confirmButtonText: 'Go to Phantom.app',
      backdrop: 'rgba(0, 0, 0, 0.8)',
      background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
      color: '#e0e0e0',
      confirmButtonColor: '#4dff5a'
    }).then((result) => {
      if (result.isConfirmed) window.open('https://phantom.app', '_blank');
    });
    return;
  }

  try {
    if (provider.isConnected && provider.publicKey) {
      walletPublicKey = provider.publicKey;
    } else {
      const resp = await provider.connect();
      walletPublicKey = resp.publicKey;
    }

    if (connectBtn) connectBtn.style.display = "none";
    if (disconnectBtn) disconnectBtn.style.display = "inline-block";
    const payBtn = document.getElementById("pay");
    if (payBtn) payBtn.style.display = "inline-block";
    const adminEl = document.getElementById("admin");
    if (adminEl) adminEl.style.display = "inline-block";

    await checkTokenBalance();
  } catch (e) {
    console.error('Error connecting to Phantom:', e);
    if (e.code === 4001 || e.message?.includes('User rejected')) {
      showAlert('info', 'Connection cancelled', 'You declined the Phantom connection');
    } else if (e.code === -32603) {
      showAlert('error', 'Phantom internal error', 'Try closing/reopening Phantom or refresh the page');
    } else {
      showAlert('error', 'Connection error', `Could not connect to Phantom. ${e.message || ''}`);
    }
  }
}

async function handleMobileRedirect() {
  const params = new URLSearchParams(window.location.search);
  const pk = params.get("publicKey");
  if (pk) {
    walletPublicKey = new solanaWeb3.PublicKey(pk);
    if (connectBtn) connectBtn.style.display = "none";
    if (disconnectBtn) disconnectBtn.style.display = "inline-block";
    const payBtn = document.getElementById("pay");
    if (payBtn) payBtn.style.display = "inline-block";
    await checkTokenBalance();
  }
}

async function disconnectPhantom() {
  try { await window.solana.disconnect(); } catch (e) {}
  walletPublicKey = null;
  clearInfo();
  if (disconnectBtn) disconnectBtn.style.display = "none";
  if (connectBtn) connectBtn.style.display = "inline-block";
  const payBtn = document.getElementById("pay");
  if (payBtn) payBtn.style.display = "none";
  const adminEl = document.getElementById("admin");
  if (adminEl) adminEl.style.display = "none";
  if (typeof desactivarClickComic === 'function') desactivarClickComic();
  if (typeof bloquearComic === 'function') bloquearComic();
}

async function checkAutoConnect() {
  try {
    let provider = null;
    if (window.phantom?.solana?.isPhantom) provider = window.phantom.solana;
    else if (window.solana?.isPhantom) provider = window.solana;
    if (provider) {
      const resp = await provider.connect({ onlyIfTrusted: true });
      if (resp.publicKey) {
        walletPublicKey = resp.publicKey;
        if (connectBtn) connectBtn.style.display = "none";
        if (disconnectBtn) disconnectBtn.style.display = "inline-block";
        const payBtn = document.getElementById("pay");
        if (payBtn) payBtn.style.display = "inline-block";
        const adminEl = document.getElementById("admin");
        if (adminEl) adminEl.style.display = "inline-block";
        await checkTokenBalance();
      }
    }
  } catch (e) {
    console.log('No previous Phantom connection');
  }
}

const KNOWN_VLTN_MINTS = [
  "9Z3FmHsMvETwt42RS5U5bQ6HWztorCNgbjzAWRGPpump"
];

async function checkTokenBalance() {
  if (!walletPublicKey) return;
  try {
    const TOKEN_PROGRAM_ID = new solanaWeb3.PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
    const TOKEN_2022_PROGRAM_ID = new solanaWeb3.PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");

    const [splTokens, t22Tokens] = await Promise.all([
      connection.getParsedTokenAccountsByOwner(walletPublicKey, { programId: TOKEN_PROGRAM_ID }),
      connection.getParsedTokenAccountsByOwner(walletPublicKey, { programId: TOKEN_2022_PROGRAM_ID }).catch(() => ({ value: [] }))
    ]);

    const wallet = walletPublicKey.toString();
    const splMints = splTokens.value.map(t => ({
      mint: t.account.data.parsed.info.mint,
      amount: t.account.data.parsed.info.tokenAmount.uiAmount || 0,
      program: "spl"
    }));
    const t22Mints = t22Tokens.value.map(t => ({
      mint: t.account.data.parsed.info.mint,
      amount: t.account.data.parsed.info.tokenAmount.uiAmount || 0,
      program: "token-2022"
    }));
    const allMints = [...splMints, ...t22Mints];

    console.log(`[VLTN] Wallet: ${wallet}`);
    console.log(`[VLTN] Configured mint: ${TOKEN_MINT}`);
    console.log(`[VLTN] SPL token accounts: ${splTokens.value.length}, Token-2022: ${t22Tokens.value.length}`);
    if (allMints.length) {
      console.log("[VLTN] Token holdings:", allMints);
      const pumpMints = allMints.filter(t => t.mint.endsWith("pump"));
      if (pumpMints.length) console.log("[VLTN] Pump-fun tokens:", pumpMints);
    }

    let matched = allMints.find(t => t.mint === TOKEN_MINT && t.amount > 0);
    if (!matched) {
      matched = allMints.find(t => KNOWN_VLTN_MINTS.includes(t.mint) && t.amount > 0);
      if (matched) {
        console.warn(`[VLTN] Held mint ${matched.mint} differs from configured ${TOKEN_MINT}. Unlocking anyway.`);
      }
    }

    if (matched) {
      console.log(`[VLTN] ✅ Holder verified — ${matched.amount} VLTN at ${matched.mint} (${matched.program})`);
      if (typeof desb === "function") await desb();
      return;
    }

    const exactInList = allMints.find(t => t.mint === TOKEN_MINT);
    if (exactInList) {
      console.warn(`[VLTN] ⚠ Mint matches but amount is ${exactInList.amount} (must be > 0)`);
    }

    console.log("[VLTN] ❌ No matching VLTN balance found");

    const pumpRows = allMints
      .filter(t => t.mint.endsWith("pump") && t.amount > 0)
      .map(t => `<tr><td style="font-family:monospace;font-size:11px;color:#7aa0b8;padding:4px 8px;text-align:left;">${t.mint.slice(0, 8)}…${t.mint.slice(-6)}</td><td style="font-family:monospace;color:#4dff5a;padding:4px 8px;text-align:right;">${Number(t.amount).toLocaleString()}</td></tr>`)
      .join("");

    const diagBlock = pumpRows
      ? `<details style="margin-top:14px;text-align:left;"><summary style="cursor:pointer;color:#3ad6ff;font-size:13px;">Show pump tokens in your wallet</summary><table style="width:100%;margin-top:10px;border-collapse:collapse;background:rgba(0,0,0,0.3);border-radius:8px;overflow:hidden;">${pumpRows}</table><p style="font-size:11px;color:#7aa0b8;margin-top:8px;">If one of these IS your VLTN, share it with the team.</p></details>`
      : `<p style="font-size:12px;color:#7aa0b8;margin-top:10px;">Wallet: ${wallet.slice(0,4)}…${wallet.slice(-4)} · ${allMints.length} SPL token(s)</p>`;

    Swal.fire({
      title: "VLTN not detected",
      html: `
        <p style="margin-bottom:10px;">We couldn't find Velatron at the configured contract:</p>
        <p style="font-family:monospace;font-size:11px;color:#4dff5a;word-break:break-all;background:rgba(77,255,90,0.06);padding:8px;border-radius:6px;">${TOKEN_MINT}</p>
        <a href="https://dexscreener.com/solana/26m5m3nwgake4zavkd3zetys5hjwdxe6xbwpdtslhy1o" target="_blank" rel="noopener" style="display:inline-block;margin-top:14px;padding:10px 18px;background:#4dff5a;color:#0a1f08;border-radius:8px;font-weight:700;text-decoration:none;">Get VLTN on DEX Screener →</a>
        ${diagBlock}`,
      icon: "warning",
      showConfirmButton: true,
      confirmButtonText: "OK",
      backdrop: "rgba(0, 0, 0, 0.8)",
      background: "linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)",
      color: "#e0e0e0",
      confirmButtonColor: "#4dff5a",
      width: 500,
      customClass: {
        popup: "swal-velatron-popup",
        title: "swal-velatron-title",
        confirmButton: "swal-velatron-button"
      }
    });
  } catch (e) {
    console.error("[VLTN] Error fetching SPL token:", e);
    setInfoText("Error fetching SPL token", "red");
  }
}

async function contributeToVelatron() {
  try {
    let solPriceUSD = 0;
    try {
      const priceResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
      const priceData = await priceResponse.json();
      solPriceUSD = priceData.solana.usd;
    } catch (e) { solPriceUSD = 0; }

    const { value: inputAmount } = await Swal.fire({
      title: 'Contribute to Velatron',
      html: `
        <p style="margin-bottom:15px;">Enter the amount of SOL you want to contribute</p>
        ${solPriceUSD > 0 ? `<p style="font-size:12px;color:#888;margin-bottom:10px;">1 SOL ≈ $${solPriceUSD.toFixed(2)} USD</p>` : ''}
        <div id="usdConversion" style="color:#4dff5a;font-size:14px;margin-top:10px;min-height:20px;"></div>`,
      input: 'number', inputValue: 0.008,
      inputAttributes: { min: '0.001', step: '0.001', placeholder: 'Amount in SOL', id: 'solInput' },
      showCancelButton: true, confirmButtonText: 'Continue', cancelButtonText: 'Cancel',
      backdrop: 'rgba(0, 0, 0, 0.8)',
      background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
      color: '#e0e0e0', confirmButtonColor: '#4dff5a',
      didOpen: () => {
        const input = document.getElementById('solInput');
        const usdDiv = document.getElementById('usdConversion');
        const updateUSD = () => {
          const solAmount = parseFloat(input.value) || 0;
          if (solPriceUSD > 0 && solAmount > 0) {
            usdDiv.textContent = `≈ $${(solAmount * solPriceUSD).toFixed(2)} USD`;
          } else {
            usdDiv.textContent = '';
          }
        };
        updateUSD();
        input.addEventListener('input', updateUSD);
      },
      customClass: { popup: 'swal-velatron-popup', title: 'swal-velatron-title', confirmButton: 'swal-velatron-button' },
      inputValidator: (value) => {
        if (!value || parseFloat(value) <= 0) return 'Please enter a valid amount';
        if (parseFloat(value) < 0.001) return 'Minimum amount is 0.001 SOL';
      }
    });

    if (!inputAmount) return;

    const montoSOL = parseFloat(inputAmount);
    const lamports = Math.floor(montoSOL * LAMPORTS_PER_SOL);
    const usdAmount = solPriceUSD > 0 ? (montoSOL * solPriceUSD).toFixed(2) : null;

    const balance = await connection.getBalance(walletPublicKey);
    const feeEstimate = 5000;

    if (balance < lamports + feeEstimate) {
      showAlert('error', 'Insufficient Balance', `You need at least ${(montoSOL + feeEstimate / LAMPORTS_PER_SOL).toFixed(4)} SOL (including fees)`);
      return;
    }

    const confirmResult = await Swal.fire({
      title: 'Confirm Contribution',
      html: `
        <p>You are about to contribute:</p>
        <p><strong style="color:#4dff5a;font-size:24px;">${montoSOL} SOL</strong></p>
        ${usdAmount ? `<p style="color:#888;font-size:16px;">≈ $${usdAmount} USD</p>` : ''}
        <p style="font-size:12px;margin-top:10px;color:#888;">Plus network fees (~0.000005 SOL)</p>`,
      icon: 'question', showCancelButton: true,
      confirmButtonText: 'Send', cancelButtonText: 'Cancel',
      backdrop: 'rgba(0, 0, 0, 0.8)',
      background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
      color: '#e0e0e0', confirmButtonColor: '#4dff5a',
      customClass: { popup: 'swal-velatron-popup', title: 'swal-velatron-title', confirmButton: 'swal-velatron-button' }
    });

    if (!confirmResult.isConfirmed) return;

    const destino = new PublicKey(MERCHANT_WALLET);
    const tx = new Transaction().add(
      SystemProgram.transfer({ fromPubkey: walletPublicKey, toPubkey: destino, lamports })
    );
    tx.feePayer = walletPublicKey;
    tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;

    const signedTx = await window.solana.signTransaction(tx);
    await connection.sendRawTransaction(signedTx.serialize());

    const successMsg = usdAmount
      ? `Thank you for your ${montoSOL} SOL (≈ $${usdAmount} USD) contribution!`
      : `Thank you for your ${montoSOL} SOL contribution!`;
    showAlert('success', 'Contribution Sent!', successMsg);
    if (typeof desb === 'function') await desb();
  } catch (e) {
    console.error(e);
    showAlert('info', 'Transaction Cancelled', 'The transaction was cancelled or failed');
  }
}

async function donateToCreator() {
  try {
    let solPriceUSD = 0;
    try {
      const priceResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
      const priceData = await priceResponse.json();
      solPriceUSD = priceData.solana.usd;
    } catch (e) { solPriceUSD = 0; }

    const { value: inputAmount } = await Swal.fire({
      title: 'Donate to Creator',
      html: `
        <p style="margin-bottom:15px;">How much SOL do you want to donate to this comic's creator?</p>
        ${solPriceUSD > 0 ? `<p style="font-size:12px;color:#888;margin-bottom:10px;">1 SOL ≈ $${solPriceUSD.toFixed(2)} USD</p>` : ''}
        <div id="usdConversion" style="color:#4dff5a;font-size:14px;margin-top:10px;min-height:20px;"></div>`,
      input: 'number', inputValue: 0.01,
      inputAttributes: { min: '0.001', step: '0.001', placeholder: 'Amount in SOL', id: 'solInput' },
      showCancelButton: true, confirmButtonText: 'Continue', cancelButtonText: 'Cancel',
      backdrop: 'rgba(0, 0, 0, 0.8)',
      background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
      color: '#e0e0e0', confirmButtonColor: '#4dff5a',
      didOpen: () => {
        const input = document.getElementById('solInput');
        const usdDiv = document.getElementById('usdConversion');
        const updateUSD = () => {
          const solAmount = parseFloat(input.value) || 0;
          if (solPriceUSD > 0 && solAmount > 0) {
            usdDiv.textContent = `≈ $${(solAmount * solPriceUSD).toFixed(2)} USD`;
          } else {
            usdDiv.textContent = '';
          }
        };
        updateUSD();
        input.addEventListener('input', updateUSD);
      },
      customClass: { popup: 'swal-velatron-popup', title: 'swal-velatron-title', confirmButton: 'swal-velatron-button' },
      inputValidator: (value) => {
        if (!value || parseFloat(value) <= 0) return 'Please enter a valid amount';
        if (parseFloat(value) < 0.001) return 'Minimum amount is 0.001 SOL';
      }
    });

    if (!inputAmount) return;

    const montoSOL = parseFloat(inputAmount);
    const lamports = Math.floor(montoSOL * LAMPORTS_PER_SOL);
    const usdAmount = solPriceUSD > 0 ? (montoSOL * solPriceUSD).toFixed(2) : null;

    const balance = await connection.getBalance(walletPublicKey);
    const feeEstimate = 5000;

    if (balance < lamports + feeEstimate) {
      showAlert('error', 'Insufficient Balance', `You need at least ${(montoSOL + feeEstimate / LAMPORTS_PER_SOL).toFixed(4)} SOL (including fees)`);
      return;
    }

    const confirmResult = await Swal.fire({
      title: 'Confirm Donation',
      html: `
        <p>You will donate to the creator:</p>
        <p><strong style="color:#4dff5a;font-size:24px;">${montoSOL} SOL</strong></p>
        ${usdAmount ? `<p style="color:#888;font-size:16px;">≈ $${usdAmount} USD</p>` : ''}
        <p style="font-size:12px;margin-top:10px;color:#888;">Plus network fee (~0.000005 SOL)</p>`,
      icon: 'question', showCancelButton: true,
      confirmButtonText: 'Send', cancelButtonText: 'Cancel',
      backdrop: 'rgba(0, 0, 0, 0.8)',
      background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
      color: '#e0e0e0', confirmButtonColor: '#4dff5a',
      customClass: { popup: 'swal-velatron-popup', title: 'swal-velatron-title', confirmButton: 'swal-velatron-button' }
    });

    if (!confirmResult.isConfirmed) return;

    const velatronFee = Math.floor(lamports * 0.01);
    const creatorAmount = lamports - velatronFee;

    const destinoCreador = new PublicKey(window.currentComicWallet);
    const destinoVelatron = new PublicKey(MERCHANT_WALLET);

    const tx = new Transaction()
      .add(SystemProgram.transfer({ fromPubkey: walletPublicKey, toPubkey: destinoCreador, lamports: creatorAmount }))
      .add(SystemProgram.transfer({ fromPubkey: walletPublicKey, toPubkey: destinoVelatron, lamports: velatronFee }));
    tx.feePayer = walletPublicKey;
    tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;

    const signedTx = await window.solana.signTransaction(tx);
    await connection.sendRawTransaction(signedTx.serialize());

    const creatorSOL = (creatorAmount / LAMPORTS_PER_SOL).toFixed(4);
    const velatronSOL = (velatronFee / LAMPORTS_PER_SOL).toFixed(6);

    showAlert('success', 'Donation Sent!',
      `Thanks for donating ${montoSOL} SOL! ${creatorSOL} SOL to creator + ${velatronSOL} SOL to Velatron (1%)`);
  } catch (e) {
    console.error(e);
    showAlert('info', 'Transaction Cancelled', 'The transaction was cancelled or failed');
  }
}

if (connectBtn) connectBtn.addEventListener("click", connectPhantom);
if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectPhantom);
