import { useState, useEffect } from 'react';
import { CopyIcon } from './Copy';
const IP = '127.0.0.1';
export default function App() {
    // State management for URL, loading, errors, and history
    const [longUrl, setLongUrl] = useState('');
    const [shortenedLinks, setShortenedLinks] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [copiedLink, setCopiedLink] = useState(null);

    // Load history from localStorage on initial render
    useEffect(() => {
        const storedLinks = localStorage.getItem('shortenedLinks');
        if (storedLinks) {
            setShortenedLinks(JSON.parse(storedLinks));
        }
    }, []);

    // Save history to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem('shortenedLinks', JSON.stringify(shortenedLinks));
    }, [shortenedLinks]);

    // Function to handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!longUrl) {
            setError({ message: "Please enter a URL to shorten." });
            return;
        }

        setIsLoading(true);

        try {
            // Using the local backend API
            const response = await fetch(`http://${IP}:3001/shorten`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ longUrl }),
            });
            
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Something went wrong.');
            }
            
            const newLink = {
                original: longUrl,
                short: data.shortUrl,
                code: data.shortUrl.split('/').pop(),
            };

            // Add new link to the top of the history and prevent duplicates
            setShortenedLinks(prevLinks => [newLink, ...prevLinks.filter(link => link.code !== newLink.code)]);
            setLongUrl('');

        } catch (err) {
            setError({ message: err.message });
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    // Function to copy link to clipboard
    const handleCopy = (shortLink) => {
        navigator.clipboard.writeText(shortLink).then(() => {
            setCopiedLink(shortLink);
            setTimeout(() => setCopiedLink(null), 3000); // Reset after 3 seconds
        }).catch(err => {
            console.error("Failed to copy text: ", err);
        });
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white font-sans flex flex-col items-center p-4 selection:bg-indigo-500 selection:text-white">
            <div className="w-full max-w-3xl mx-auto">
                {/* Header Section */}
                <header className="text-center my-8 md:my-12">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-cyan-400 text-transparent bg-clip-text">URL Shortener</h1>
                    <p className="text-slate-400 mt-3 text-lg">Create clean, short links in seconds.</p>
                </header>

                <main>
                    {/* URL Shortening Form */}
                    <div className="relative bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl shadow-2xl p-6 md:p-8">
                        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500/10 to-transparent rounded-xl -z-10"></div>
                        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4">
                            <input
                                type="url"
                                value={longUrl}
                                onChange={(e) => setLongUrl(e.target.value)}
                                placeholder="Enter a long URL here..."
                                className="flex-grow p-4 bg-slate-700 rounded-lg border border-slate-600 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all duration-300 text-white placeholder-slate-400 text-lg"
                                disabled={isLoading}
                            />
                            <button
                                type="submit"
                                className="px-6 py-4 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 transition-colors duration-300 shadow-lg disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center text-lg"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : 'Shorten It!'}
                            </button>
                        </form>
                        {error && <p className="text-red-400 mt-4 text-center md:text-left">{error.message}</p>}
                    </div>

                    {/* History Section */}
                    {shortenedLinks.length > 0 && (
                         <div className="mt-12">
                            <h2 className="text-2xl font-bold text-center mb-6 text-slate-300">Your Link History</h2>
                            <div className="space-y-4">
                                {shortenedLinks.map((link, index) => (
                                    <div key={link.code + index} className="bg-slate-800 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in transition-all duration-300">
                                        <p className="text-slate-300 truncate text-sm md:text-base flex-1" title={link.original}>
                                            {link.original}
                                        </p>
                                        <div className="flex items-center gap-4">
                                            <a href={link.short} target="_blank" rel="noopener noreferrer" className="text-cyan-400 font-semibold hover:text-cyan-300 transition-colors">
                                                {link.short}
                                            </a>
                                            <button
                                                onClick={() => handleCopy(link.short)}
                                                className={`px-4 py-2 rounded-md text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${copiedLink === link.short ? 'bg-green-500 text-white' : 'bg-slate-600 hover:bg-slate-500 text-slate-200'}`}
                                            >
                                                <CopyIcon className="w-4 h-4" />
                                                {copiedLink === link.short ? 'Copied!' : 'Copy'}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </main>
            </div>
            {/* Footer */}
            <footer className="text-center py-6 mt-auto">
                <p className="text-slate-500">Powered by React & Tailwind CSS</p>
            </footer>
        </div>
    );
}

// import React, { useState } from 'react';
// import './App.css';

// function App() {
//   const [longUrl, setLongUrl] = useState('');
//   const [shortUrl, setShortUrl] = useState('');
//   const [error, setError] = useState('');

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');
//     setShortUrl('');

//     if (!longUrl) {
//       setError('Please enter a URL to shorten.');
//       return;
//     }

//     try {
//       const response = await fetch('/api/shorten', {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({ longUrl }),
//       });

//       if (!response.ok) {
//         throw new Error('Network response was not ok');
//       }

//       const data = await response.json();
//       setShortUrl(data.shortUrl);
//     } catch (error) {
//       setError('There was a problem shortening the URL. Please try again.');
//       console.error('Error:', error);
//     }
//   };

//   return (
//     <div className="App bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center font-sans">
//       <div className="container mx-auto p-8 rounded-lg shadow-2xl bg-gray-800 border border-gray-700 w-full max-w-lg">
//         <h1 className="text-5xl font-bold mb-8 text-center text-teal-400">URL Shortener</h1>
//         <form onSubmit={handleSubmit} className="flex flex-col gap-6">
//           <input
//             type="url"
//             className="w-full p-4 rounded-md bg-gray-700 border border-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 transition duration-300"
//             placeholder="Enter a long URL"
//             value={longUrl}
//             onChange={(e) => setLongUrl(e.target.value)}
//           />
//           <button type="submit" className="w-full bg-teal-500 hover:bg-teal-600 text-white font-bold p-4 rounded-md transition duration-300 transform hover:scale-105">
//             Shorten
//           </button>
//         </form>
//         {shortUrl && (
//           <div className="mt-8 p-4 bg-gray-700 rounded-md text-center">
//             <p className="text-lg">Short URL:</p>
//             <a href={shortUrl} target="_blank" rel="noopener noreferrer" className="text-teal-400 hover:underline break-all">
//               {shortUrl}
//             </a>
//           </div>
//         )}
//         {error && (
//           <div className="mt-6 p-4 bg-red-800 border border-red-600 rounded-md text-center">
//             <p className="text-white font-semibold">{error}</p>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// export default App;
