import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const api = axios.create({
    baseURL: 'http://localhost:5001',
    withCredentials: true 
});

function App() {
    const [user, setUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);

    useEffect(() => {
        const checkLoginStatus = async () => {
            try {
                const { data } = await api.get('/api/me');
                setUser(data);
            } catch (error) {
                console.log("User not authenticated");
                setUser(null);
            }
            setAuthChecked(true);
        };
        checkLoginStatus();
    }, []);

    const handleLogout = async () => {
        try {
            await api.get('/api/logout');
            setUser(null);
        } catch (error) {
            console.error('Error logging out:', error);
        }
    };

    return (
        <div className="app-container">
            {!authChecked ? (
                <LoadingSpinner />
            ) : !user ? (
                <LoginPage />
            ) : (
                <MainApp user={user} onLogout={handleLogout} />
            )}
        </div>
    );
}

function LoadingSpinner() {
  return (
    <div className="loading-spinner">
      <svg className="loading-spinner-svg" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle opacity="0.25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path opacity="0.75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </div>
  );
}

function LoginPage() {
    const handleGoogleLogin = () => {
        window.location.href = 'http://localhost:5001/auth/google';
    };
    const handleGitHubLogin = () => {
        window.location.href = 'http://localhost:5001/auth/github';
    };

    return (
        <div className="login-page animate-fadeIn">
            <div className="login-card">
                <div className="login-icon-wrapper">
                  <IconImageSearch className="icon-svg" />
                </div>
                <h1>
                  Welcome to <span>PixelFind</span>
                </h1>
                <p className="login-subtitle">
                  Log in to start your creative journey.
                </p>
                <div className="login-buttons">
                    <button
                        onClick={handleGoogleLogin}
                        className="login-button google-login"
                    >
                        <IconGoogle className="icon-svg" />
                        Sign in with Google
                    </button>
                    <button
                        onClick={handleGitHubLogin}
                        className="login-button github-login"
                    >
                        <IconGitHub className="icon-svg" />
                        Sign in with GitHub
                    </button>
                </div>
            </div>
        </div>
    );
}

function MainApp({ user, onLogout }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState({ total: 0, results: [] });
    const [selectedImages, setSelectedImages] = useState(new Set());
    const [topSearches, setTopSearches] = useState([]);
    const [searchHistory, setSearchHistory] = useState([]);
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        fetchTopSearches();
        fetchSearchHistory();
    }, []);

    const fetchTopSearches = async () => {
        try {
            const { data } = await api.get('/api/top-searches');
            setTopSearches(data);
        } catch (error) {
            console.error('Error fetching top searches:', error);
        }
    };

    const fetchSearchHistory = async () => {
        try {
            const { data } = await api.get('/api/history');
            setSearchHistory(data);
        } catch (error) {
            console.error('Error fetching search history:', error);
        }
    };

    const performSearch = async (termToSearch) => {
      if (!termToSearch) return;

      setIsLoading(true);
      setMessage('');
      setSearchResults({ total: 0, results: [] });
      setSelectedImages(new Set());
      setSearchTerm(termToSearch);

      try {
          const { data } = await api.post('/api/search', { term: termToSearch });
          setSearchResults(data);
          setMessage(`Showing ${data.results.length} of ${data.total} results for '${termToSearch}'`);
          fetchSearchHistory();
          fetchTopSearches();
      } catch (error) {
          console.error('Error performing search:', error);
          setMessage(`Error: ${error.message}`);
          if (error.response && error.response.status === 401) {
              onLogout();
          }
      }
      setIsLoading(false);
    };

    const handleFormSubmit = (e) => {
      e.preventDefault();
      performSearch(searchTerm);
    };

    const handleImageSelect = (id) => {
        const newSelection = new Set(selectedImages);
        if (newSelection.has(id)) {
            newSelection.delete(id);
        } else {
            newSelection.add(id);
        }
        setSelectedImages(newSelection);
    };

    return (
        <div className="main-app animate-fadeIn">
            <header className="app-header">
                <h1>PixelFind</h1>
                <div className="header-user-info">
                    <div className="user-details">
                        <span className="user-details-name">{user.displayName}</span>
                        <p className="user-details-email">{user.email}</p>
                    </div>
                    <button 
                      onClick={onLogout} 
                      className="logout-button"
                    >
                      <IconLogout className="icon-svg" />
                      Logout
                    </button>
                </div>
            </header>

            <div className="top-searches-bar">
                <span className="top-searches-label">Top Searches:</span>
                <div className="top-searches-buttons">
                  {topSearches.length > 0 ? topSearches.map((term, i) => (
                      <button 
                        key={i} 
                        onClick={() => performSearch(term)}
                        className="top-searches-button"
                      >
                        {term}
                      </button>
                  )) : <span className="history-empty">No searches yet</span>}
                </div>
            </div>

            <div className="main-content">
                
                <main className="main-column">
                    <form onSubmit={handleFormSubmit} className="search-form">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search for high-resolution images..."
                            className="search-input"
                        />
                        <button 
                          type="submit" 
                          className="search-button"
                          disabled={isLoading}
                        >
                          <IconSearch className="icon-svg" />
                        </button>
                    </form>

                    <div className="results-info">
                      <p className="results-message">{message}</p>
                      {searchResults.results.length > 0 && (
                          <p className="results-selected-count">
                            Selected: {selectedImages.size} images
                          </p>
                      )}
                    </div>

                    {isLoading ? (
                      <div className="loading-spinner" style={{minHeight: '30vh'}}>
                        <LoadingSpinner />
                      </div>
                    ) : (
                      <div className="results-grid">
                          {searchResults.results.map((image) => (
                              <ImageCard 
                                key={image.id} 
                                image={image} 
                                isSelected={selectedImages.has(image.id)}
                                onSelect={handleImageSelect}
                              />
                          ))}
                      </div>
                    )}
                </main>

                <aside className="history-aside animate-fadeIn">
                    <h3>Search History</h3>
                    <ul className="history-list">
                        {searchHistory.length > 0 ? searchHistory.map((search) => (
                            <li 
                              key={search._id} 
                              onClick={() => performSearch(search.term)}
                              className="history-item"
                            >
                                <div className="history-item-content">
                                  <span className="history-item-term">{search.term}</span>
                                  <span className="history-item-date">{new Date(search.timestamp).toLocaleDateString()}</span>
                                </div>
                            </li>
                        )) : (
                          <p className="history-empty">Your search history will appear here.</p>
                        )}
                    </ul>
                </aside>
            </div>
        </div>
    );
}

function ImageCard({ image, isSelected, onSelect }) {
  return (
    <div 
      className="image-card-wrapper group animate-fadeIn"
      onClick={() => onSelect(image.id)}
    >
      <img
          src={image.url}
          alt={image.alt}
          className={`image-card-img ${isSelected ? 'selected' : ''}`}
      />
      <div className={`image-card-checkbox ${isSelected ? 'selected' : ''}`}>
        {isSelected && <IconCheck className="icon-svg" />}
      </div>
    </div>
  );
}

function IconGoogle(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48px" height="48px">
      <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
      <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
      <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
      <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C39.712,34.438,44,28.718,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
    </svg>
  );
}

function IconGitHub(props) {
  return (
    <svg {...props} fill="currentColor" viewBox="0 0 16 16">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>
    </svg>
  );
}

function IconImageSearch(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l-1-1m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconLogout(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  );
}

function IconSearch(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

function IconCheck(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

export default App;