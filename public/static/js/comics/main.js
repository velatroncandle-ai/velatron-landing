let comics = {};
let comicsMetadata = {};
let currentComic = [];
let currentComicId = '';
window.currentComicWallet = null;
let pageIndex = 0;
let touchStartX = 0;
let touchEndX = 0;
const swipeThreshold = 50;

let likes = 0;
let hasLiked = false;
let userRating = 0;
let totalRatings = 0;
let sumRatings = 0;

async function loadComicsFromServer() {
  try {
    const response = await fetch('/list-comics');
    const data = await response.json();
    if (data.success && data.comics) {
      processComicsData(data.comics);
      return true;
    }
  } catch (error) {
    try {
      const response = await fetch('comics.json');
      const data = await response.json();
      processComicsData(data);
      return true;
    } catch (jsonError) {
      console.error('No comics could be loaded');
      return false;
    }
  }
}

function processComicsData(comicsData) {
  const newComics = {};
  comicsMetadata = {};
  Object.keys(comicsData).forEach(key => {
    const comic = comicsData[key];
    newComics[key] = comic.images;
    comicsMetadata[key] = {
      cover: comic.cover,
      folder: comic.folder,
      season: comic.season,
      count: comic.count,
      wallet_address: comic.wallet_address,
      comic_name: comic.comic_name
    };
  });
  if (Object.keys(newComics).length > 0) {
    comics = newComics;
    renderComicGrid();
  }
}

function renderComicGrid() {
  const container = document.getElementById('comicGridContainer');
  if (!container) return;
  container.replaceChildren();

  Object.keys(comics).forEach((comicId) => {
    const metadata = comicsMetadata[comicId];
    const isTrailer = comicId.toLowerCase().includes('trailer') ||
                      (metadata.folder || '').toLowerCase().includes('trailer');

    const comicDiv = document.createElement('div');
    comicDiv.className = isTrailer ? 'comic-item' : 'comic-item locked';
    comicDiv.id = `comic-${comicId}`;
    comicDiv.onclick = () => openComic(comicId);
    comicDiv.style.position = 'relative';

    const statsDiv = document.createElement('div');
    statsDiv.className = 'comic-stats';

    const likeWrap = document.createElement('div');
    likeWrap.className = 'stat-item likes';
    const likeIcon = document.createElement('span');
    likeIcon.className = 'stat-icon';
    likeIcon.textContent = '❤️';
    const likeNum = document.createElement('span');
    likeNum.id = `likes-${comicId}`;
    likeNum.textContent = '0';
    likeWrap.appendChild(likeIcon);
    likeWrap.appendChild(likeNum);

    const rateWrap = document.createElement('div');
    rateWrap.className = 'stat-item rating';
    const rateIcon = document.createElement('span');
    rateIcon.className = 'stat-icon';
    rateIcon.textContent = '⭐';
    const rateNum = document.createElement('span');
    rateNum.id = `rating-${comicId}`;
    rateNum.textContent = '0';
    rateWrap.appendChild(rateIcon);
    rateWrap.appendChild(rateNum);

    statsDiv.appendChild(likeWrap);
    statsDiv.appendChild(rateWrap);

    const img = document.createElement('img');
    img.src = metadata.cover;
    img.alt = metadata.folder;

    const titleDiv = document.createElement('div');
    titleDiv.className = 'comic-title';
    titleDiv.textContent = metadata.folder.charAt(0).toUpperCase() + metadata.folder.slice(1);

    const lockDiv = document.createElement('div');
    lockDiv.className = 'lock-icon';
    lockDiv.textContent = '🔒';
    comicDiv.appendChild(lockDiv);

    comicDiv.appendChild(statsDiv);
    comicDiv.appendChild(img);
    comicDiv.appendChild(titleDiv);
    container.appendChild(comicDiv);
  });

  loadAllComicsStats();
}

function filterComics() {
  const searchInput = document.getElementById('searchInput');
  if (!searchInput) return;
  const filter = searchInput.value.toLowerCase();
  document.querySelectorAll('.comic-item').forEach(item => {
    const title = item.querySelector('.comic-title');
    if (!title) return;
    item.style.display = title.textContent.toLowerCase().includes(filter) ? '' : 'none';
  });
}

function openComic(temporada = 'temporada1') {
  currentComic = comics[temporada] || comics.temporada1;
  if (!currentComic) return;
  currentComicId = temporada;
  const metadata = comicsMetadata[temporada];
  window.currentComicWallet = metadata?.wallet_address || null;

  switchPage('reader');
  loadPage(0);
  initTouchControls();
  const wc = document.querySelector('.wallet-controls');
  if (wc) wc.style.display = 'none';
  const ip = document.getElementById('interactionsPanel');
  if (ip) ip.style.display = 'block';
  const adminEl = document.getElementById('admin');
  if (adminEl) adminEl.style.display = 'none';
  loadInteractionData();
}

function goHome() {
  switchPage('home');
  const wc = document.querySelector('.wallet-controls');
  if (wc) wc.style.display = 'flex';
  const ip = document.getElementById('interactionsPanel');
  if (ip) ip.style.display = 'none';
  const adminEl = document.getElementById('admin');
  if (adminEl) adminEl.style.display = 'block';
  currentComicId = '';
  loadAllComicsStats();
}

function switchPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
}

function loadPage(index, direction = 'next') {
  if (index >= 0 && index < currentComic.length) {
    pageIndex = index;
    const img = document.getElementById('comicPage');
    if (!img) return;
    img.classList.remove('flip-next', 'flip-prev');
    setTimeout(() => {
      img.classList.add(direction === 'next' ? 'flip-next' : 'flip-prev');
    }, 10);
    setTimeout(() => { img.src = currentComic[index]; }, 500);
    setTimeout(() => { img.classList.remove('flip-next', 'flip-prev'); }, 1000);
  }
}

function nextPage() {
  if (pageIndex < currentComic.length - 1) loadPage(pageIndex + 1, 'next');
}

function prevPage() {
  if (pageIndex > 0) loadPage(pageIndex - 1, 'prev');
}

function initTouchControls() {
  const comicImg = document.getElementById('comicPage');
  if (!comicImg) return;
  comicImg.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  comicImg.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });
  comicImg.addEventListener('click', () => {
    nextPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function handleSwipe() {
  const swipeDistance = touchEndX - touchStartX;
  if (swipeDistance < -swipeThreshold) {
    nextPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (swipeDistance > swipeThreshold) {
    prevPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function loadAllComicsStats() {
  Object.keys(comics).forEach(comicId => {
    const savedData = localStorage.getItem(`comicInteractions_${comicId}`);
    let likesVal = 0;
    let rating = 0;
    if (savedData) {
      const data = JSON.parse(savedData);
      likesVal = data.likes || 0;
      const tr = data.totalRatings || 0;
      const sr = data.sumRatings || 0;
      rating = tr > 0 ? Math.round(sr / tr) : 0;
    }
    const likesEl = document.getElementById(`likes-${comicId}`);
    const rateEl = document.getElementById(`rating-${comicId}`);
    if (likesEl) likesEl.textContent = likesVal;
    if (rateEl) rateEl.textContent = rating;
  });
}

function loadInteractionData() {
  if (!currentComicId) return;
  const savedData = localStorage.getItem(`comicInteractions_${currentComicId}`);
  if (savedData) {
    const data = JSON.parse(savedData);
    likes = data.likes || 0;
    hasLiked = data.hasLiked || false;
    userRating = data.userRating || 0;
    totalRatings = data.totalRatings || 0;
    sumRatings = data.sumRatings || 0;
  } else {
    likes = 0; hasLiked = false; userRating = 0; totalRatings = 0; sumRatings = 0;
  }
  updateLikeDisplay();
  updateRatingDisplay();
}

function saveInteractionData() {
  if (!currentComicId) return;
  const data = { likes, hasLiked, userRating, totalRatings, sumRatings };
  localStorage.setItem(`comicInteractions_${currentComicId}`, JSON.stringify(data));
}

function toggleLike() {
  const likeBtn = document.getElementById('likeBtn');
  if (!likeBtn) return;
  if (!hasLiked) {
    likes++; hasLiked = true; likeBtn.classList.add('liked');
  } else {
    likes--; hasLiked = false; likeBtn.classList.remove('liked');
  }
  updateLikeDisplay();
  saveInteractionData();
  updateComicThumbnail();
}

function updateLikeDisplay() {
  const lc = document.getElementById('likeCount');
  if (lc) lc.textContent = likes;
  const likeBtn = document.getElementById('likeBtn');
  if (!likeBtn) return;
  likeBtn.classList.toggle('liked', hasLiked);
}

function rateComic(stars) {
  if (userRating > 0) {
    sumRatings -= userRating;
  } else {
    totalRatings++;
  }
  userRating = stars * 20;
  sumRatings += userRating;
  updateRatingDisplay();
  saveInteractionData();
  updateComicThumbnail();
  document.querySelectorAll('.star').forEach((star, index) => {
    star.classList.toggle('active', index < stars);
  });
}

function updateComicThumbnail() {
  if (!currentComicId) return;
  const likesEl = document.getElementById(`likes-${currentComicId}`);
  const rateEl = document.getElementById(`rating-${currentComicId}`);
  const averageRating = totalRatings > 0 ? Math.round(sumRatings / totalRatings) : 0;
  if (likesEl) likesEl.textContent = likes;
  if (rateEl) rateEl.textContent = averageRating;
}

function updateRatingDisplay() {
  const averageRating = totalRatings > 0 ? Math.round(sumRatings / totalRatings) : 0;
  const score = document.getElementById('ratingScore');
  if (score) score.textContent = averageRating;
  const fill = document.getElementById('ratingBarFill');
  if (fill) fill.style.width = averageRating + '%';
  const userStars = userRating / 20;
  document.querySelectorAll('.star').forEach((star, index) => {
    star.classList.toggle('active', index < userStars);
  });
}

function openDonateModal() {
  if (!walletPublicKey) {
    Swal.fire({
      title: 'Connect your wallet',
      text: 'You need to connect Phantom to donate',
      icon: 'info',
      confirmButtonText: 'Connect',
      backdrop: 'rgba(0, 0, 0, 0.8)',
      background: 'linear-gradient(135deg, #1a2a3a 0%, #0f1f2f 100%)',
      color: '#e0e0e0',
      confirmButtonColor: '#4dff5a'
    }).then((result) => { if (result.isConfirmed) connectPhantom(); });
    return;
  }
  if (!window.currentComicWallet) {
    showAlert('warning', 'No wallet configured', 'This comic does not have a wallet address for donations');
    return;
  }
  donateToCreator();
  const donationData = localStorage.getItem(`comicDonations_${currentComicId}`);
  const donations = donationData ? JSON.parse(donationData) : [];
  donations.push({
    timestamp: new Date().toISOString(),
    wallet: walletPublicKey.toString().slice(0, 8)
  });
  localStorage.setItem(`comicDonations_${currentComicId}`, JSON.stringify(donations));
}

async function desb() {
  const lock = document.getElementById('comicLock');
  const content = document.getElementById('comicContent');
  if (lock) lock.style.display = 'none';
  if (content) content.style.display = 'block';
  activarClicComics();
  desbloCommic();
}

function esTrailer(comic) {
  const title = comic.querySelector('.comic-title');
  return title && title.textContent.toLowerCase().includes('trailer');
}

function desactivarClickComic() {
  document.querySelectorAll('.comic-grid .comic-item').forEach(comic => {
    if (esTrailer(comic)) {
      comic.style.pointerEvents = 'auto';
      return;
    }
    comic.style.pointerEvents = 'none';
  });
}

function activarClicComics() {
  document.querySelectorAll('.comic-grid .comic-item').forEach(comic => {
    if (comic.id) document.getElementById(comic.id).style.pointerEvents = 'auto';
  });
}

function desbloCommic() {
  document.querySelectorAll('.comic-grid .comic-item').forEach(comic => {
    comic.classList.remove('locked');
    const lockIcon = comic.querySelector('.lock-icon');
    if (lockIcon) lockIcon.remove();
  });
}

function bloquearComic() {
  document.querySelectorAll('.comic-grid .comic-item').forEach(comic => {
    if (esTrailer(comic)) {
      comic.classList.remove('locked');
      comic.style.pointerEvents = 'auto';
      const lockIcon = comic.querySelector('.lock-icon');
      if (lockIcon) lockIcon.remove();
      return;
    }
    comic.classList.add('locked');
    comic.style.pointerEvents = 'none';
    if (!comic.querySelector('.lock-icon')) {
      const lock = document.createElement('div');
      lock.className = 'lock-icon';
      lock.textContent = '🔒';
      comic.appendChild(lock);
    }
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  await loadComicsFromServer();
  desactivarClickComic();
  loadInteractionData();
  loadAllComicsStats();
  const reader = document.getElementById('reader');
  if (reader && reader.classList.contains('active')) initTouchControls();
  await checkAutoConnect();
  handleMobileRedirect();
});
