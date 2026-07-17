import React, { useState, useEffect } from 'react';
import { 
  Film, 
  Tv, 
  Plus, 
  Search, 
  Star, 
  Trash2, 
  Edit2, 
  Play, 
  Check, 
  RotateCcw, 
  Download, 
  Upload, 
  ArrowUpDown, 
  X, 
  ChevronRight,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { POPULAR_ITEMS, GENRES } from './data/popularItems';
import './App.css';

// Predefined emojis for selection
const EMOJIS = ['📺', '🎬', '🍿', '🐉', '🕵️', '😂', '👻', '🚀', '💘', '⚔️', '🧟', '🏆'];

// Default gradients based on title hash for poster backgrounds
const GRADIENTS = [
  'linear-gradient(135deg, #1e1b4b, #311042)', // Indigo / Purple
  'linear-gradient(135deg, #064e3b, #022c22)', // Green
  'linear-gradient(135deg, #4c0519, #881337)', // Rose
  'linear-gradient(135deg, #451a03, #78350f)', // Amber
  'linear-gradient(135deg, #172554, #1e3a8a)', // Blue
  'linear-gradient(135deg, #3b0764, #581c87)'  // Violet
];

const getGradient = (title) => {
  const code = [...title].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return GRADIENTS[code % GRADIENTS.length];
};

const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export default function App() {
  // --- STATE ---
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('seance-data');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Navigation tab: 'discover' (default homepage) or 'tracker'
  const [activeView, setActiveView] = useState('discover');
  
  // Discover filters
  const [selectedGenre, setSelectedGenre] = useState('Tous');

  // Tracker filters
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // Form states
  const [formType, setFormType] = useState('serie'); // 'serie' | 'film'
  const [formTitle, setFormTitle] = useState('');
  const [formEmoji, setFormEmoji] = useState('📺');
  const [formSeasons, setFormSeasons] = useState(1);
  const [formEps, setFormEps] = useState(10);
  const [formStatus, setFormStatus] = useState('todo');
  const [formNotes, setFormNotes] = useState('');
  const [formPosterUrl, setFormPosterUrl] = useState('');

  // Online search states
  const [onlineSearchQuery, setOnlineSearchQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Save to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem('seance-data', JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [items]);

  // Debounced search for movie/series database (IMDb proxy)
  useEffect(() => {
    if (!onlineSearchQuery.trim()) {
      setOnlineResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingOnline(true);
      try {
        const res = await fetch(`https://imdb.iamidiotareyoutoo.com/search?q=${encodeURIComponent(onlineSearchQuery)}`);
        const json = await res.json();
        if (json.ok && Array.isArray(json.description)) {
          setOnlineResults(json.description.slice(0, 5)); // Limit to top 5 suggestions
        } else {
          setOnlineResults([]);
        }
      } catch (err) {
        console.error("Error fetching online search results:", err);
      } finally {
        setIsSearchingOnline(false);
      }
    }, 400); // 400ms debounce
    return () => clearTimeout(timer);
  }, [onlineSearchQuery]);

  // Sync default emoji when form type changes (only when creating a new item without search)
  useEffect(() => {
    if (!editingItem && !formPosterUrl) {
      setFormEmoji(formType === 'serie' ? '📺' : '🎬');
    }
  }, [formType, editingItem, formPosterUrl]);

  // --- ACTIONS ---
  const openAddModal = () => {
    setEditingItem(null);
    setFormType('serie');
    setFormTitle('');
    setFormEmoji('📺');
    setFormSeasons(1);
    setFormEps(10);
    setFormStatus('todo');
    setFormNotes('');
    setFormPosterUrl('');
    setOnlineSearchQuery('');
    setOnlineResults([]);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormType(item.type);
    setFormTitle(item.title);
    setFormEmoji(item.emoji);
    setFormSeasons(item.seasons || 1);
    setFormEps(item.eps || 10);
    setFormStatus(item.status);
    setFormNotes(item.notes || '');
    setFormPosterUrl(item.posterUrl || '');
    setOnlineSearchQuery('');
    setOnlineResults([]);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const totalEps = formType === 'serie' ? formSeasons * formEps : 1;
    
    // Celebratory trigger
    let shouldCelebrate = false;

    if (editingItem) {
      // Editing existing
      const previousStatus = editingItem.status;
      
      setItems(prevItems => prevItems.map(it => {
        if (it.id === editingItem.id) {
          let newWatched = it.watched;
          if (formType === 'serie') {
            if (formStatus === 'done') newWatched = totalEps;
            else if (newWatched > totalEps) newWatched = totalEps;
          } else {
            newWatched = formStatus === 'done' ? 1 : 0;
          }

          if (formStatus === 'done' && previousStatus !== 'done') {
            shouldCelebrate = true;
          }

          return {
            ...it,
            title: formTitle.trim(),
            type: formType,
            emoji: formEmoji,
            seasons: formType === 'serie' ? Number(formSeasons) : 0,
            eps: formType === 'serie' ? Number(formEps) : 0,
            status: formStatus,
            notes: formNotes.trim(),
            posterUrl: formPosterUrl,
            watched: newWatched,
            updatedAt: Date.now()
          };
        }
        return it;
      }));
    } else {
      // Creating new
      if (formStatus === 'done') {
        shouldCelebrate = true;
      }

      const newItem = {
        id: generateId(),
        title: formTitle.trim(),
        type: formType,
        emoji: formEmoji,
        seasons: formType === 'serie' ? Number(formSeasons) : 0,
        eps: formType === 'serie' ? Number(formEps) : 0,
        watched: formStatus === 'done' ? totalEps : 0,
        status: formStatus,
        rating: 0,
        notes: formNotes.trim(),
        posterUrl: formPosterUrl,
        updatedAt: Date.now()
      };

      setItems(prevItems => [newItem, ...prevItems]);
    }

    if (shouldCelebrate) {
      triggerConfetti();
    }

    closeModal();
  };

  // Quick Add from Discover page
  const handleQuickAdd = (popularItem) => {
    if (items.some(it => it.title === popularItem.title)) return;

    const newItem = {
      id: generateId(),
      title: popularItem.title,
      type: popularItem.type,
      emoji: popularItem.emoji,
      seasons: popularItem.seasons,
      eps: popularItem.eps,
      watched: 0,
      status: 'todo',
      rating: 0,
      notes: popularItem.notes,
      posterUrl: popularItem.posterUrl,
      updatedAt: Date.now()
    };

    setItems(prevItems => [newItem, ...prevItems]);
    triggerConfetti();
  };

  const handleDelete = (id, title) => {
    if (window.confirm(`Supprimer « ${title} » ?`)) {
      setItems(prev => prev.filter(i => i.id !== id));
    }
  };

  const handleUpdateProgress = (id, increment) => {
    let shouldCelebrate = false;
    
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const total = item.seasons * item.eps;
        let newWatched = item.watched + (increment ? 1 : -1);
        newWatched = Math.max(0, Math.min(total, newWatched));
        
        let newStatus = item.status;
        if (newWatched === total && item.watched !== total) {
          newStatus = 'done';
          shouldCelebrate = true;
        } else if (newWatched > 0 && newWatched < total && item.status !== 'watching') {
          newStatus = 'watching';
        } else if (newWatched === 0 && item.status === 'watching') {
          newStatus = 'todo';
        }

        return {
          ...item,
          watched: newWatched,
          status: newStatus,
          updatedAt: Date.now()
        };
      }
      return item;
    }));

    if (shouldCelebrate) {
      triggerConfetti();
    }
  };

  const handleSetStatus = (id, newStatus) => {
    let shouldCelebrate = false;
    
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const total = item.type === 'serie' ? item.seasons * item.eps : 1;
        let newWatched = item.watched;
        
        if (newStatus === 'done') {
          newWatched = total;
          if (item.status !== 'done') {
            shouldCelebrate = true;
          }
        } else if (newStatus === 'watching' && item.status === 'done') {
          newWatched = 0; // reset for rewatch
        }

        return {
          ...item,
          status: newStatus,
          watched: newWatched,
          updatedAt: Date.now()
        };
      }
      return item;
    }));

    if (shouldCelebrate) {
      triggerConfetti();
    }
  };

  const handleRate = (id, rating) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          rating,
          updatedAt: Date.now()
        };
      }
      return item;
    }));
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#F5C518', '#a78bfa', '#10b981', '#3b82f6', '#ffffff']
    });
  };

  // --- ONLINE DATA AUTO-POPULATION ---
  const handleSelectOnlineItem = async (apiItem) => {
    setFormTitle(apiItem['#TITLE']);
    setFormEmoji(formType === 'serie' ? '📺' : '🎬');
    
    const poster = apiItem['#IMG_POSTER'] || '';
    setFormPosterUrl(poster);
    
    let descriptionText = `📅 Sortie : ${apiItem['#YEAR'] || 'Inconnue'}\n👥 Acteurs : ${apiItem['#ACTORS'] || 'Non spécifiés'}\n🔗 IMDb : https://imdb.com/title/${apiItem['#IMDB_ID']}`;
    setFormNotes(descriptionText);

    // Clear search
    setOnlineSearchQuery('');
    setOnlineResults([]);

    // Check if it is a show on TVmaze using the IMDb ID
    setIsSearchingOnline(true);
    try {
      const imdbId = apiItem['#IMDB_ID'];
      const tvmazeRes = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${imdbId}`);
      if (tvmazeRes.ok) {
        const tvmazeShow = await tvmazeRes.json();
        if (tvmazeShow && tvmazeShow.id) {
          // It's a TV show!
          setFormType('serie');
          setFormEmoji('📺');
          
          // Get season & episode details
          const seasonsRes = await fetch(`https://api.tvmaze.com/shows/${tvmazeShow.id}/seasons`);
          if (seasonsRes.ok) {
            const seasonsData = await seasonsRes.json();
            if (Array.isArray(seasonsData) && seasonsData.length > 0) {
              setFormSeasons(seasonsData.length);
              const totalEps = seasonsData.reduce((acc, s) => acc + (s.episodeOrder || 0), 0);
              const avgEps = Math.round(totalEps / seasonsData.length) || 10;
              setFormEps(avgEps);
            }
          }
          
          if (tvmazeShow.summary) {
            const synopsis = tvmazeShow.summary.replace(/<[^>]*>/g, '');
            descriptionText += `\n\n📝 Synopsis :\n${synopsis}`;
            setFormNotes(descriptionText);
          }
        }
      } else {
        setFormType('film');
        setFormEmoji('🎬');
      }
    } catch (err) {
      console.error("TVmaze lookup error:", err);
      setFormType('film');
      setFormEmoji('🎬');
    } finally {
      setIsSearchingOnline(false);
    }
  };

  // --- DATA IMPORT / EXPORT ---
  const handleExport = () => {
    try {
      const dataStr = JSON.stringify(items, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `seance_suivi_${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("Erreur lors de l'exportation des données.");
    }
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result);
        if (Array.isArray(parsed)) {
          const valid = parsed.every(it => it.id && it.title && it.type && it.status);
          if (valid) {
            setItems(parsed);
            triggerConfetti();
            alert(`${parsed.length} éléments importés avec succès !`);
          } else {
            alert("Format de fichier invalide. Les données ne correspondent pas à la structure attendue.");
          }
        } else {
          alert("Le fichier doit contenir une liste d'éléments.");
        }
      } catch (err) {
        alert("Erreur lors de la lecture du fichier JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset file input
  };

  // --- STATS CALCULATION ---
  const countWatching = items.filter(i => i.status === 'watching').length;
  const countTodo = items.filter(i => i.status === 'todo').length;
  const countDone = items.filter(i => i.status === 'done').length;
  const totalEpsWatched = items.reduce((acc, it) => {
    if (it.type === 'serie') {
      return acc + (it.watched || 0);
    } else {
      return acc + (it.status === 'done' ? 1 : 0);
    }
  }, 0);

  // --- FILTER & SORT LOGIC ---
  const filteredItems = items
    .filter(item => {
      const matchFilter = filter === 'all' || item.status === filter;
      const matchSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchFilter && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'updatedAt') {
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      }
      if (sortBy === 'rating') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === 'progress') {
        const getPct = (it) => {
          if (it.status === 'done') return 100;
          if (it.type === 'film') return 0;
          const tot = it.seasons * it.eps;
          return tot > 0 ? (it.watched / tot) * 100 : 0;
        };
        return getPct(b) - getPct(a);
      }
      return 0;
    });

  // Discover page category filter
  const filteredPopular = POPULAR_ITEMS.filter(item => {
    if (selectedGenre === 'Tous') return true;
    return item.genres.includes(selectedGenre);
  });

  return (
    <div className="app-container">
      {/* ---------- NAVBAR ---------- */}
      <nav className="nav-header">
        <div className="nav-logo">
          Séan<em>ce</em>
        </div>
        <div className="nav-links">
          <button 
            className={`nav-btn ${activeView === 'discover' ? 'active' : ''}`}
            onClick={() => setActiveView('discover')}
          >
            Accueil
          </button>
          <button 
            className={`nav-btn ${activeView === 'tracker' ? 'active' : ''}`}
            onClick={() => setActiveView('tracker')}
          >
            Mon Suivi
          </button>
        </div>
        <div className="nav-actions">
          <button className="icon-btn" onClick={handleExport} title="Exporter les données (JSON)">
            <Download size={18} />
          </button>
          <label className="icon-btn" title="Importer les données (JSON)" style={{ cursor: 'pointer' }}>
            <Upload size={18} />
            <input 
              type="file" 
              accept=".json" 
              onChange={handleImport} 
              style={{ display: 'none' }} 
            />
          </label>
        </div>
      </nav>

      {/* ========================================================================= */}
      {/* DISCOVER / HOME VIEW */}
      {/* ========================================================================= */}
      {activeView === 'discover' && (
        <div className="discover-view-container">
          {/* HERO BANNER - Dune: Part Two */}
          {POPULAR_ITEMS.length > 0 && (() => {
            const heroItem = POPULAR_ITEMS[0];
            const isHeroInTracker = items.some(it => it.title === heroItem.title);
            return (
              <div 
                className="discover-hero" 
                style={{ 
                  backgroundImage: `linear-gradient(to bottom, rgba(7, 9, 19, 0.4) 0%, rgba(7, 9, 19, 0.95) 90%), url(https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1200)`
                }}
              >
                {/* Visual poster next to title */}
                <div className="hero-flex">
                  <div className="hero-content">
                    <span className="hero-badge"><Sparkles size={12} /> À L'AFFICHE</span>
                    <h2 className="hero-title">{heroItem.title}</h2>
                    <div className="hero-genres">
                      {heroItem.genres.map(g => (
                        <span key={g} className="hero-genre-tag">{g}</span>
                      ))}
                    </div>
                    <p className="hero-synopsis">
                      Paul Atreides s'unit à Chani et aux Fremen pour mener la révolte contre les conspirateurs qui ont détruit sa famille. Un voyage mythique dans le désert profond d'Arrakis.
                    </p>
                    <button 
                      className={`hero-add-btn ${isHeroInTracker ? 'added' : ''}`}
                      onClick={() => handleQuickAdd(heroItem)}
                      disabled={isHeroInTracker}
                    >
                      {isHeroInTracker ? '✓ Déjà dans mon suivi' : '+ Ajouter à mon suivi'}
                    </button>
                  </div>
                  <div className="hero-poster-frame">
                    <img src={heroItem.posterUrl} alt="" className="hero-poster-img" />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* CATEGORIES ROW */}
          <div className="genres-filter-section">
            <h3 className="section-title">Parcourir par catégories</h3>
            <div className="genres-carousel">
              {GENRES.map(genre => (
                <button
                  key={genre}
                  className={`genre-pill-btn ${selectedGenre === genre ? 'active' : ''}`}
                  onClick={() => setSelectedGenre(genre)}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          {/* POPULAR MOVIES GRID */}
          <div className="discover-grid-section">
            <h3 className="section-title">Les films et séries du moment ({selectedGenre})</h3>
            <div className="discover-grid">
              {filteredPopular.map(pop => {
                const isInTracker = items.some(it => it.title === pop.title);
                return (
                  <article key={pop.id} className="discover-card">
                    <div 
                      className="discover-poster-area" 
                      style={{ backgroundImage: `url(${pop.posterUrl})` }}
                    >
                      <span className={`discover-type-badge ${pop.type}`}>
                        {pop.type === 'serie' ? 'Série' : 'Film'}
                      </span>
                    </div>
                    <div className="discover-details">
                      <h4 className="discover-title">{pop.title}</h4>
                      <div className="discover-meta-row">
                        {pop.genres.slice(0, 2).map(g => (
                          <span key={g} className="discover-genre-pill">{g}</span>
                        ))}
                      </div>
                      <button
                        className={`discover-btn-add ${isInTracker ? 'added' : ''}`}
                        onClick={() => handleQuickAdd(pop)}
                        disabled={isInTracker}
                      >
                        {isInTracker ? '✓ Ajouté' : '+ Suivre'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TRACKER / MY LIST VIEW */}
      {/* ========================================================================= */}
      {activeView === 'tracker' && (
        <div>
          {/* ---------- STATS ---------- */}
          <div className="stats-grid">
            <div className="stat-card watching">
              <div className="stat-icon-wrap">
                <Tv size={24} />
              </div>
              <div className="stat-details">
                <b>{countWatching}</b>
                <span>En cours</span>
              </div>
            </div>
            
            <div className="stat-card todo">
              <div className="stat-icon-wrap">
                <Film size={24} />
              </div>
              <div className="stat-details">
                <b>{countTodo}</b>
                <span>À voir</span>
              </div>
            </div>
            
            <div className="stat-card done">
              <div className="stat-icon-wrap">
                <Check size={24} />
              </div>
              <div className="stat-details">
                <b>{countDone}</b>
                <span>Terminés</span>
              </div>
            </div>
            
            <div className="stat-card progress-stat">
              <div className="stat-icon-wrap">
                <Star size={24} />
              </div>
              <div className="stat-details">
                <b>{totalEpsWatched}</b>
                <span>Vu / Épisodes</span>
              </div>
            </div>
          </div>

          {/* ---------- TOOLBAR ---------- */}
          <div className="toolbar">
            <div className="tabs">
              <button 
                className={`tab ${filter === 'all' ? 'active all' : ''}`} 
                onClick={() => setFilter('all')}
              >
                Tout <span className="count">{items.length}</span>
              </button>
              <button 
                className={`tab ${filter === 'watching' ? 'active watching' : ''}`} 
                onClick={() => setFilter('watching')}
              >
                En cours <span className="count">{countWatching}</span>
              </button>
              <button 
                className={`tab ${filter === 'todo' ? 'active todo' : ''}`} 
                onClick={() => setFilter('todo')}
              >
                À voir <span className="count">{countTodo}</span>
              </button>
              <button 
                className={`tab ${filter === 'done' ? 'active done' : ''}`} 
                onClick={() => setFilter('done')}
              >
                Terminés <span className="count">{countDone}</span>
              </button>
            </div>

            <div className="search-wrapper">
              <Search size={18} className="search-icon" />
              <input 
                type="text" 
                className="search-input" 
                placeholder="Rechercher un titre ou une note..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="sort-select-wrapper">
              <ArrowUpDown size={16} style={{ color: 'var(--text-secondary)' }} />
              <span>Trier par</span>
              <select 
                className="sort-select" 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="updatedAt">Récents</option>
                <option value="title">Titre A-Z</option>
                <option value="progress">Progression</option>
                <option value="rating">Note</option>
              </select>
            </div>

            <button className="add-btn" onClick={openAddModal}>
              <Plus size={18} />
              <span>Ajouter</span>
            </button>
          </div>

          {/* ---------- GRID CONTENT ---------- */}
          <main>
            {filteredItems.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🍿</div>
                <h3>Aucun résultat</h3>
                <p>
                  {items.length === 0 
                    ? "Votre liste est vide. Cliquez sur « Ajouter » pour enregistrer votre première série ou film !" 
                    : "Aucun élément ne correspond à votre recherche ou filtre."}
                </p>
              </div>
            ) : (
              <div className="items-grid">
                {filteredItems.map(item => {
                  const total = item.type === 'serie' ? item.seasons * item.eps : 1;
                  const pct = Math.min(100, Math.round((item.watched / total) * 100));
                  
                  let curS = 1;
                  let curE = 0;
                  if (item.type === 'serie' && item.watched > 0) {
                    if (item.watched >= total) {
                      curS = item.seasons;
                      curE = item.eps;
                    } else {
                      curS = Math.floor(item.watched / item.eps) + 1;
                      curE = item.watched % item.eps;
                    }
                  }

                  return (
                    <article key={item.id} className={`card st-${item.status}`}>
                      <div 
                        className="poster-area" 
                        style={{ 
                          backgroundImage: item.posterUrl ? `url(${item.posterUrl})` : getGradient(item.title),
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                      >
                        {!item.posterUrl && <span style={{ position: 'relative', zIndex: 1 }}>{item.emoji}</span>}
                        <span className={`badge-type ${item.type}`}>
                          {item.type === 'serie' ? <Tv size={12} /> : <Film size={12} />}
                          {item.type === 'serie' ? 'Série' : 'Film'}
                        </span>
                        <span className={`badge-status ${item.status}`}>
                          {item.status === 'watching' ? 'En cours' : item.status === 'todo' ? 'À voir' : 'Terminé'}
                        </span>
                      </div>

                      <div className="card-content">
                        <div className="card-header-row">
                          <div>
                            <h2 className="card-title">{item.title}</h2>
                            {item.type === 'serie' ? (
                              <div className="card-meta-text">
                                {item.seasons} saison{item.seasons > 1 ? 's' : ''} · {total} ép.
                              </div>
                            ) : (
                              <div className="card-meta-text">Film unique</div>
                            )}
                          </div>
                        </div>

                        {/* Progress details for series */}
                        {item.type === 'serie' && (
                          <div className="progress-container">
                            <div className="progress-header">
                              <span>Progression</span>
                              <strong>{item.watched}/{total} ({pct}%)</strong>
                            </div>
                            <div className="progress-bar-outer">
                              <div className="progress-bar-inner" style={{ width: `${pct}%` }}></div>
                            </div>
                            {item.status !== 'done' && item.watched > 0 && item.watched < total && (
                              <div className="location-indicator">
                                <ChevronRight size={14} style={{ color: 'var(--watch)' }} />
                                <span>Rendu à : <b>S{curS} E{curE === 0 ? item.eps : curE}</b></span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Episode controls */}
                        {item.status === 'watching' && item.type === 'serie' && (
                          <div className="episode-controls">
                            <button 
                              className="ep-action-btn decrement" 
                              onClick={() => handleUpdateProgress(item.id, false)}
                              title="-1 épisode"
                            >
                              - 1 Ép.
                            </button>
                            <button 
                              className="ep-action-btn" 
                              onClick={() => handleUpdateProgress(item.id, true)}
                              title="+1 épisode"
                            >
                              + 1 Épisode
                            </button>
                          </div>
                        )}

                        {/* Personal Notes */}
                        {item.notes && (
                          <p className="card-notes" title={item.notes} style={{ whiteSpace: 'pre-line' }}>
                            {item.notes}
                          </p>
                        )}

                        {/* Rating stars if completed */}
                        {item.status === 'done' && (
                          <div className="rating-stars">
                            {[1, 2, 3, 4, 5].map(n => (
                              <button
                                key={n}
                                className={`rating-star-btn ${item.rating >= n ? 'active' : ''}`}
                                onClick={() => handleRate(item.id, n)}
                                aria-label={`Évaluer ${n} étoiles`}
                              >
                                <Star size={18} fill={item.rating >= n ? "currentColor" : "none"} />
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Bottom Actions footer */}
                        <div className="card-actions-footer">
                          {item.status === 'todo' && (
                            <button 
                              className="footer-btn start" 
                              onClick={() => handleSetStatus(item.id, 'watching')}
                            >
                              <Play size={12} />
                              <span>Commencer</span>
                            </button>
                          )}
                          {item.status === 'watching' && (
                            <button 
                              className="footer-btn complete" 
                              onClick={() => handleSetStatus(item.id, 'done')}
                            >
                              <Check size={12} />
                              <span>Terminer</span>
                            </button>
                          )}
                          {item.status === 'done' && (
                            <button 
                              className="footer-btn rewatch" 
                              onClick={() => handleSetStatus(item.id, 'watching')}
                            >
                              <RotateCcw size={12} />
                              <span>Revoir</span>
                            </button>
                          )}
                          <button 
                            className="footer-btn" 
                            onClick={() => openEditModal(item)}
                          >
                            <Edit2 size={12} />
                            <span>Modifier</span>
                          </button>
                          <button 
                            className="footer-btn delete" 
                            onClick={() => handleDelete(item.id, item.title)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      )}

      {/* ---------- MODAL FORM (ADD / EDIT) ---------- */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingItem ? 'Modifier' : 'Ajouter'}</h2>
              <button className="modal-close-btn" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              {/* Online Search Field */}
              <div className="form-field">
                <label>Rechercher un film ou une série en ligne</label>
                <div className="search-online-wrapper">
                  <Search size={18} className="search-online-icon" />
                  <input
                    type="text"
                    className="modal-input search-online-input"
                    placeholder="Tapez un titre (ex: Inception, Friends...)"
                    value={onlineSearchQuery}
                    onChange={(e) => setOnlineSearchQuery(e.target.value)}
                  />
                  {isSearchingOnline && (
                    <div className="spinner-wrapper">
                      <div className="inline-spinner"></div>
                    </div>
                  )}
                </div>
                
                {/* Suggestions dropdown */}
                {onlineResults.length > 0 && (
                  <ul className="online-suggestions-list">
                    {onlineResults.map(res => (
                      <li 
                        key={res['#IMDB_ID']} 
                        className="online-suggestion-item"
                        onClick={() => handleSelectOnlineItem(res)}
                      >
                        {res['#IMG_POSTER'] ? (
                          <img src={res['#IMG_POSTER']} alt="" className="suggestion-poster-thumb" />
                        ) : (
                          <div className="suggestion-poster-thumb-fallback">🎬</div>
                        )}
                        <div className="suggestion-detail">
                          <span className="suggestion-title">{res['#TITLE']}</span>
                          <span className="suggestion-meta">
                            {res['#YEAR'] ? `${res['#YEAR']}` : ''}
                            {res['#ACTORS'] ? ` · ${res['#ACTORS']}` : ''}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="form-field">
                <label>Type</label>
                <div className="type-toggle-group">
                  <button
                    type="button"
                    className={`type-toggle-btn ${formType === 'serie' ? 'active' : ''}`}
                    onClick={() => setFormType('serie')}
                  >
                    <Tv size={16} />
                    <span>Série</span>
                  </button>
                  <button
                    type="button"
                    className={`type-toggle-btn ${formType === 'film' ? 'active' : ''}`}
                    onClick={() => setFormType('film')}
                  >
                    <Film size={16} />
                    <span>Film</span>
                  </button>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="formTitle">Titre</label>
                <input
                  id="formTitle"
                  type="text"
                  className="modal-input"
                  placeholder="Saisissez ou recherchez un titre..."
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                />
              </div>

              {!formPosterUrl && (
                <div className="form-field">
                  <label>Icône / Emoji (Si pas d'affiche)</label>
                  <div className="emoji-selection-row">
                    {EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        type="button"
                        className={`emoji-selector-btn ${formEmoji === emoji ? 'active' : ''}`}
                        onClick={() => setFormEmoji(emoji)}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formPosterUrl && (
                <div className="form-field poster-preview-field">
                  <label>Affiche Sélectionnée</label>
                  <div className="poster-preview-wrapper">
                    <img src={formPosterUrl} alt="Affiche" className="poster-preview-img" />
                    <button 
                      type="button" 
                      className="remove-poster-btn" 
                      onClick={() => setFormPosterUrl('')}
                      title="Supprimer l'affiche"
                    >
                      <Trash2 size={16} /> Enlever l'affiche
                    </button>
                  </div>
                </div>
              )}

              {formType === 'serie' && (
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="formSeasons">Saisons</label>
                    <input
                      id="formSeasons"
                      type="number"
                      min="1"
                      className="modal-input"
                      value={formSeasons}
                      onChange={(e) => setFormSeasons(Math.max(1, Number(e.target.value)))}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="formEps">Épisodes / Saison</label>
                    <input
                      id="formEps"
                      type="number"
                      min="1"
                      className="modal-input"
                      value={formEps}
                      onChange={(e) => setFormEps(Math.max(1, Number(e.target.value)))}
                    />
                  </div>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="formStatus">Statut</label>
                <select
                  id="formStatus"
                  className="modal-select"
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                >
                  <option value="todo">À voir</option>
                  <option value="watching">En cours</option>
                  <option value="done">Terminé</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="formNotes">Notes, Commentaires & Synopsis</label>
                <textarea
                  id="formNotes"
                  className="modal-textarea"
                  placeholder="Notes personnelles, synopsis, acteurs..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  style={{ minHeight: '120px' }}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="modal-btn-cancel" onClick={closeModal}>
                  Annuler
                </button>
                <button type="submit" className="modal-btn-save">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
