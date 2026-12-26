// OMDb API key supplied for this project.
// Note: a key stored in frontend JavaScript is visible to website visitors.
const API_KEY = '71ced02d';
const API_URL = 'https://www.omdbapi.com/';
const RANDOM_SEARCH_TERM = 'Christmas';

let autoClickerInterval = null;
let isLoading = false;

const elements = {};

document.addEventListener('DOMContentLoaded', () => {
    elements.posterFrame = document.getElementById('posterFrame');
    elements.title = document.getElementById('movieTitle');
    elements.meta = document.getElementById('movieMeta');
    elements.plot = document.getElementById('moviePlot');
    elements.details = document.getElementById('movieDetails');
    elements.status = document.getElementById('status');
    elements.imdbLink = document.getElementById('imdbLink');
    elements.newMovieButton = document.getElementById('newMovieButton');
    elements.autoClickerButton = document.getElementById('autoClickerButton');
    elements.searchForm = document.getElementById('searchForm');
    elements.movieSearch = document.getElementById('movieSearch');

    elements.newMovieButton.addEventListener('click', getRandomMovie);
    elements.autoClickerButton.addEventListener('click', toggleAutoClicker);
    elements.searchForm.addEventListener('submit', searchMovie);

    getRandomMovie();
});

async function requestOMDb(parameters) {
    const url = new URL(API_URL);
    url.search = new URLSearchParams({
        apikey: API_KEY,
        ...parameters
    }).toString();

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`OMDb request failed (${response.status}).`);
    }

    const data = await response.json();
    if (data.Response === 'False') {
        throw new Error(data.Error || 'No movie was found.');
    }

    return data;
}

async function getRandomMovie() {
    if (isLoading) return;

    setLoading(true, 'Finding a Christmas movie...');

    try {
        // First get the total number of matching pages, then choose a random page.
        const firstPage = await requestOMDb({
            s: RANDOM_SEARCH_TERM,
            type: 'movie',
            page: '1'
        });

        const totalResults = Number(firstPage.totalResults) || firstPage.Search.length;
        const totalPages = Math.min(100, Math.max(1, Math.ceil(totalResults / 10)));
        const randomPage = Math.floor(Math.random() * totalPages) + 1;

        const results = randomPage === 1
            ? firstPage
            : await requestOMDb({
                s: RANDOM_SEARCH_TERM,
                type: 'movie',
                page: String(randomPage)
            });

        const choices = Array.isArray(results.Search) ? results.Search : [];
        if (choices.length === 0) {
            throw new Error('No Christmas movies were returned by OMDb.');
        }

        const selectedMovie = choices[Math.floor(Math.random() * choices.length)];
        const movie = await requestOMDb({
            i: selectedMovie.imdbID,
            plot: 'full'
        });

        displayMovie(movie);
        setStatus('Here is your random Christmas movie.');
    } catch (error) {
        showError(error);
    } finally {
        setLoading(false);
    }
}

async function searchMovie(event) {
    event.preventDefault();
    const title = elements.movieSearch.value.trim();

    if (title.length < 2) {
        setStatus('Enter at least 2 characters to search.');
        elements.movieSearch.focus();
        return;
    }

    if (isLoading) return;
    setLoading(true, `Searching for “${title}”...`);

    try {
        const movie = await requestOMDb({
            t: title,
            type: 'movie',
            plot: 'full'
        });
        displayMovie(movie);
        setStatus('Movie found.');
    } catch (error) {
        showError(error);
    } finally {
        setLoading(false);
    }
}

function displayMovie(movie) {
    elements.title.textContent = movie.Title || 'Untitled movie';

    const metaParts = [movie.Year, movie.Rated, movie.Runtime].filter(isAvailable);
    elements.meta.textContent = metaParts.length
        ? metaParts.join(' · ')
        : 'Movie details';

    elements.plot.textContent = isAvailable(movie.Plot)
        ? movie.Plot
        : 'No plot summary is available for this movie.';

    elements.details.replaceChildren();
    addDetail('Genre', movie.Genre);
    addDetail('Director', movie.Director);
    addDetail('Actors', movie.Actors);
    addDetail('IMDb rating', movie.imdbRating);

    elements.posterFrame.replaceChildren();
    if (isAvailable(movie.Poster) && movie.Poster.startsWith('http')) {
        const image = document.createElement('img');
        image.src = movie.Poster;
        image.alt = `${movie.Title || 'Movie'} poster`;
        image.loading = 'eager';
        image.onerror = () => showPosterPlaceholder();
        elements.posterFrame.appendChild(image);
    } else {
        showPosterPlaceholder();
    }

    if (isAvailable(movie.imdbID)) {
        elements.imdbLink.href = `https://www.imdb.com/title/${encodeURIComponent(movie.imdbID)}/`;
        elements.imdbLink.hidden = false;
    } else {
        elements.imdbLink.hidden = true;
        elements.imdbLink.removeAttribute('href');
    }
}

function addDetail(label, value) {
    if (!isAvailable(value)) return;

    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    elements.details.append(term, description);
}

function showPosterPlaceholder() {
    const placeholder = document.createElement('div');
    placeholder.className = 'poster-placeholder';
    placeholder.textContent = 'Poster not available';
    elements.posterFrame.replaceChildren(placeholder);
}

function setLoading(loading, message) {
    isLoading = loading;
    elements.newMovieButton.disabled = loading;
    elements.newMovieButton.textContent = loading ? 'Loading...' : 'Get New Movie';
    if (message) setStatus(message);
}

function setStatus(message) {
    elements.status.textContent = message;
}

function showError(error) {
    console.error('Movie lookup error:', error);
    setStatus(`${error.message} Check the API key or try again.`);
}

function isAvailable(value) {
    return Boolean(value && value !== 'N/A');
}

function toggleAutoClicker() {
    if (autoClickerInterval) {
        clearInterval(autoClickerInterval);
        autoClickerInterval = null;
        elements.autoClickerButton.textContent = 'AutoClicker: Off';
        elements.autoClickerButton.setAttribute('aria-pressed', 'false');
        setStatus('AutoClicker stopped.');
        return;
    }

    autoClickerInterval = setInterval(() => {
        if (!isLoading) getRandomMovie();
    }, 10000);

    elements.autoClickerButton.textContent = 'AutoClicker: On';
    elements.autoClickerButton.setAttribute('aria-pressed', 'true');
    setStatus('AutoClicker is on. A new movie will appear every 10 seconds.');
}
