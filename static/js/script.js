// Lista de temporadas con sus imágenes (se carga dinámicamente desde el servidor)
    let comics = {};
    
    // Mapeo de metadata de los cómics
    let comicsMetadata = {};

    // Cargar cómics dinámicamente desde el servidor o JSON
    async function loadComicsFromServer() {
      try {
        // Intentar primero desde el servidor Python
        const response = await fetch('http://localhost:5000/list-comics');
        const data = await response.json();
        
        if (data.success && data.comics) {
          processComicsData(data.comics);
          console.log('✅ Cómics cargados desde servidor Python:', Object.keys(comics).length);
          return true;
        }
      } catch (error) {
        console.log('⚠️ Servidor Python no disponible, intentando con comics.json...');
        
        // Fallback: intentar cargar desde comics.json
        try {
          const response = await fetch('comics.json');
          const data = await response.json();
          processComicsData(data);
          console.log('✅ Cómics cargados desde comics.json:', Object.keys(comics).length);
          return true;
        } catch (jsonError) {
          console.error('❌ Error: No se pudo cargar ningún cómic');
          console.error('- Servidor Python no disponible en http://localhost:5000');
          console.error('- Archivo comics.json no encontrado');
          console.error('Soluciones:');
          console.error('1. Inicia el servidor: python server.py');
          console.error('2. O genera comics.json: python generate_comics_json.py');
          return false;
        }
      }
    } 

    // Procesar datos de cómics desde cualquier fuente
    function processComicsData(comicsData) {
      const newComics = {};
      comicsMetadata = {};
      
      // Mapear los datos al formato esperado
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
      
      // Si hay cómics, reemplazar los estáticos
      if (Object.keys(newComics).length > 0) {
        comics = newComics;
        renderComicGrid();
      }
    }

    // Renderizar dinámicamente el grid de cómics
    function renderComicGrid() {
      const container = document.getElementById('comicGridContainer');
      if (!container) return;
      
      container.innerHTML = '';
      
      Object.keys(comics).forEach((comicId, index) => {
        const metadata = comicsMetadata[comicId];
        const isFirstComic = index === 0;
        
        // Crear elemento del cómic
        const comicDiv = document.createElement('div');
        comicDiv.className = isFirstComic ? 'comic-item' : 'comic-item locked';
        comicDiv.id = `comic-${comicId}`;
        comicDiv.onclick = () => openComic(comicId);
        comicDiv.style.position = 'relative';
        
        // Stats
        const statsDiv = document.createElement('div');
        statsDiv.className = 'comic-stats';
        statsDiv.innerHTML = `
          <div class="stat-item likes">
            <span class="stat-icon">❤️</span>
            <span id="likes-${comicId}">0</span>
          </div>
          <div class="stat-item rating">
            <span class="stat-icon">⭐</span>
            <span id="rating-${comicId}">0</span>
          </div>
        `;
        
        // Imagen
        const img = document.createElement('img');
        img.src = metadata.cover;
        img.alt = metadata.folder;
        
        // Título
        const titleDiv = document.createElement('div');
        titleDiv.className = 'comic-title';
        titleDiv.textContent = metadata.folder.charAt(0).toUpperCase() + metadata.folder.slice(1);
        
        // Lock icon para cómics bloqueados
        if (!isFirstComic) {
          const lockDiv = document.createElement('div');
          lockDiv.className = 'lock-icon';
          lockDiv.textContent = '🔒';
          comicDiv.appendChild(lockDiv);
        }
        
        comicDiv.appendChild(statsDiv);
        comicDiv.appendChild(img);
        comicDiv.appendChild(titleDiv);
        
        container.appendChild(comicDiv);
      });
      
      // Cargar stats después de renderizar
      loadAllComicsStats();
    }

    // Función para filtrar cómics por búsqueda
    function filterComics() {
      const searchInput = document.getElementById('searchInput');
      const filter = searchInput.value.toLowerCase();
      const comicItems = document.querySelectorAll('.comic-item');
      
      comicItems.forEach(item => {
        const title = item.querySelector('.comic-title').textContent.toLowerCase();
        
        if (title.includes(filter)) {
          item.style.display = '';
        } else {
          item.style.display = 'none';
        }
      });
    }

    let currentComic = [];
    let currentComicId = '';
    let currentComicWallet = null; // Dirección de billetera del creador del cómic actual
    let pageIndex = 0;
    let touchStartX = 0;
    let touchEndX = 0;
    const swipeThreshold = 50; // píxeles mínimos para detectar swipe

    function openComic(temporada = 'temporada1') {
      currentComic = comics[temporada] || comics.temporada1;
      currentComicId = temporada;
      
      // Obtener la dirección de billetera del creador de este cómic
      const metadata = comicsMetadata[temporada];
      currentComicWallet = metadata?.wallet_address || null;
      
      if (!currentComicWallet) {
        console.warn('⚠️ Este cómic no tiene dirección de billetera configurada');
      }
    }
