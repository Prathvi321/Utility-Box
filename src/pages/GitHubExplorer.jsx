import React, { useState } from 'react';
import { GitBranch, Search, Loader2, AlertCircle, Star, GitFork, ExternalLink, Tag, FileCode2, Users } from 'lucide-react';

export default function GitHubExplorer() {
    const [mode, setMode] = useState('user'); // 'user' | 'repo'
    const [query, setQuery] = useState('torvalds');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [profile, setProfile] = useState(null);
    const [repos, setRepos] = useState([]);
    const [gists, setGists] = useState([]);

    const [repoData, setRepoData] = useState(null);
    const [releases, setReleases] = useState([]);

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        const q = query.trim();
        if (!q) return;

        setLoading(true);
        setError('');
        setProfile(null);
        setRepos([]);
        setGists([]);
        setRepoData(null);
        setReleases([]);

        try {
            if (mode === 'user' && !q.includes('/')) {
                const [uRes, rRes, gRes] = await Promise.all([
                    fetch(`https://api.github.com/users/${encodeURIComponent(q)}`),
                    fetch(`https://api.github.com/users/${encodeURIComponent(q)}/repos?sort=updated&per_page=12`),
                    fetch(`https://api.github.com/users/${encodeURIComponent(q)}/gists?per_page=8`)
                ]);
                if (!uRes.ok) throw new Error(uRes.status === 404 ? 'GitHub user not found.' : `GitHub API error (${uRes.status})`);
                setProfile(await uRes.json());
                if (rRes.ok) setRepos(await rRes.json());
                if (gRes.ok) setGists(await gRes.json());
            } else {
                const target = q.includes('/') ? q : `${q}/${q}`;
                const [repoRes, relRes] = await Promise.all([
                    fetch(`https://api.github.com/repos/${target}`),
                    fetch(`https://api.github.com/repos/${target}/releases?per_page=10`)
                ]);
                if (!repoRes.ok) throw new Error(repoRes.status === 404 ? 'Repository not found (use owner/repo).' : `GitHub API error (${repoRes.status})`);
                setRepoData(await repoRes.json());
                if (relRes.ok) setReleases(await relRes.json());
            }
        } catch (err) {
            setError(err?.message || 'Failed to fetch from GitHub.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <GitBranch size={22} />
                </div>
                <div className="min-w-0">
                    <h1>GitHub Explorer</h1>
                    <p>Inspect GitHub profiles, repositories, release histories, and public gists without authentication</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form onSubmit={handleSearch} className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                    <div className="flex bg-stone-100 p-1 rounded-xl shrink-0">
                        <button type="button" onClick={() => setMode('user')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${mode === 'user' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>
                            User / Org
                        </button>
                        <button type="button" onClick={() => setMode('repo')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${mode === 'repo' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>
                            owner/repo
                        </button>
                    </div>

                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={mode === 'user' ? 'Enter GitHub username (e.g. torvalds, vercel)' : 'Enter owner/repo (e.g. facebook/react)'}
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium focus:outline-none focus:border-sage-500"
                        />
                    </div>

                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 shrink-0">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Fetch</span>
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {profile && (
                    <div className="space-y-4">
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <img src={profile.avatar_url} alt={profile.login} className="w-16 h-16 rounded-2xl border border-stone-200" />
                                <div>
                                    <h2 className="text-lg font-bold text-stone-900">{profile.name || profile.login}</h2>
                                    <p className="text-xs font-mono text-stone-500">@{profile.login}</p>
                                    {profile.bio && <p className="text-xs text-stone-600 mt-1 max-w-xl">{profile.bio}</p>}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs font-bold">
                                <span className="px-3 py-1.5 bg-stone-100 rounded-xl flex items-center gap-1.5"><Users size={13} /> {profile.followers} followers</span>
                                <span className="px-3 py-1.5 bg-sage-50 text-sage-800 border border-sage-200 rounded-xl">{profile.public_repos} repos</span>
                                <a href={profile.html_url} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-sage-900 text-white rounded-xl flex items-center gap-1">
                                    Profile <ExternalLink size={12} />
                                </a>
                            </div>
                        </div>

                        {repos.length > 0 && (
                            <div className="space-y-2">
                                <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400">Recent Repositories</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {repos.map(r => (
                                        <a key={r.id} href={r.html_url} target="_blank" rel="noreferrer" className="bg-white border border-stone-200 hover:border-sage-400 rounded-2xl p-4 flex flex-col justify-between gap-2 transition-all">
                                            <div>
                                                <div className="font-bold text-sm text-stone-900 truncate">{r.name}</div>
                                                <p className="text-xs text-stone-500 line-clamp-2 mt-1">{r.description || 'No description'}</p>
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] font-semibold text-stone-500 pt-1">
                                                {r.language && <span className="px-2 py-0.5 bg-sage-50 text-sage-800 rounded">{r.language}</span>}
                                                <span className="flex items-center gap-1"><Star size={12} /> {r.stargazers_count}</span>
                                                <span className="flex items-center gap-1"><GitFork size={12} /> {r.forks_count}</span>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {gists.length > 0 && (
                            <div className="space-y-2">
                                <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400">Public Gists</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {gists.map(g => (
                                        <a key={g.id} href={g.html_url} target="_blank" rel="noreferrer" className="bg-white border border-stone-200 hover:border-sage-400 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <FileCode2 size={15} className="text-sage-600 shrink-0" />
                                                <span className="font-bold text-stone-800 truncate">{g.description || Object.keys(g.files || {})[0] || g.id}</span>
                                            </div>
                                            <ExternalLink size={13} className="text-stone-400 shrink-0" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {repoData && (
                    <div className="space-y-4">
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-bold text-stone-900">{repoData.full_name}</h2>
                                <p className="text-xs text-stone-600 mt-1">{repoData.description || 'No description'}</p>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs font-bold">
                                <span className="px-3 py-1.5 bg-stone-100 rounded-xl flex items-center gap-1"><Star size={13} /> {repoData.stargazers_count}</span>
                                <span className="px-3 py-1.5 bg-stone-100 rounded-xl flex items-center gap-1"><GitFork size={13} /> {repoData.forks_count}</span>
                                <span className="px-3 py-1.5 bg-sage-50 text-sage-800 border border-sage-200 rounded-xl">{repoData.open_issues_count} issues</span>
                                <a href={repoData.html_url} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-sage-900 text-white rounded-xl flex items-center gap-1">
                                    Repo <ExternalLink size={12} />
                                </a>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400">Release History</h3>
                            {releases.length === 0 ? (
                                <p className="text-xs text-stone-500 bg-white border border-stone-200 rounded-xl p-4">No releases published for this repository.</p>
                            ) : (
                                <div className="space-y-2">
                                    {releases.map(rel => (
                                        <a key={rel.id} href={rel.html_url} target="_blank" rel="noreferrer" className="block bg-white border border-stone-200 hover:border-sage-400 rounded-xl p-3.5 text-xs">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-stone-900 flex items-center gap-1.5">
                                                    <Tag size={13} className="text-sage-600" /> {rel.name || rel.tag_name}
                                                </span>
                                                <span className="text-stone-400">{new Date(rel.published_at).toLocaleDateString()}</span>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
