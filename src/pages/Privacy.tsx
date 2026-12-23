import React from 'react';
import { Link } from 'react-router-dom';
import SpotifyIcon from '../pic/Spotify_icon.svg.png';

const Privacy: React.FC = () => {
  return (
    <div className="min-h-screen bg-zinc-900 text-white">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#18181b] to-[#18d862de] py-6 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <img src={SpotifyIcon} alt="Spotify Icon" className="h-14 w-14 mr-2" />
            <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
          </div>
          <Link 
            to="/login" 
            className="bg-white text-[#18d860] px-4 py-2 rounded-full font-medium hover:bg-gray-200 transition"
          >
            Back to Login
          </Link>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-gray-800 rounded-lg p-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[#18d860] mb-4">Hitster-Online Privacy Policy</h2>
            <p className="text-gray-300 text-sm">Last updated: {new Date().toLocaleDateString()}</p>
          </div>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">What Data We Access</h3>
            <div className="bg-gray-700 rounded-lg p-4 mb-4">
              <p className="mb-3 text-gray-300">When you use our app, we access the following from your Spotify account:</p>
              <ul className="space-y-2">
                <li className="flex items-start space-x-2">
                  <span className="text-green-400 mt-1">•</span>
                  <span><strong>Your Spotify playlists:</strong> To display your music collection and let you select playlists for the game</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-400 mt-1">•</span>
                  <span><strong>Your profile information:</strong> Your display name and profile picture to personalize the experience</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-400 mt-1">•</span>
                  <span><strong>Track metadata:</strong> Song names, artists, album names, and release dates for the guessing game</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-400 mt-1">•</span>
                  <span><strong>Your liked songs:</strong> To include your saved tracks in the game options</span>
                </li>
              </ul>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">What We DON'T Do</h3>
            <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
              <ul className="space-y-2">
                <li className="flex items-start space-x-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>We <strong>don't store</strong> your data on our servers</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>We <strong>don't track</strong> your listening habits or behavior</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>We <strong>don't share</strong> your information with third parties</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>We <strong>don't store</strong> your Spotify credentials or passwords</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>We <strong>don't collect</strong> personal information like email, phone, or address</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-red-400 mt-1">✗</span>
                  <span>We <strong>don't use</strong> analytics or tracking cookies</span>
                </li>
              </ul>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">How We Use Your Data</h3>
            <div className="bg-gray-700 rounded-lg p-4">
              <p className="mb-3 text-gray-300">Your Spotify data is used exclusively for:</p>
              <ul className="list-disc pl-6 space-y-2 text-gray-300">
                <li>Displaying your playlists so you can choose which ones to play</li>
                <li>Randomly selecting songs from your chosen playlists for the guessing game</li>
                <li>Showing track information (artist, song name, album, release year) when you reveal answers</li>
                <li>Personalizing the interface with your name and profile picture</li>
              </ul>
              <p className="mt-3 text-green-300 text-sm">
                <strong>Important:</strong> All data processing happens in your web browser. Nothing is sent to our servers.
              </p>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">Data Storage & Security</h3>
            <div className="bg-gray-700 rounded-lg p-4">
              <ul className="space-y-3 text-gray-300">
                <li>
                  <strong>Local Storage:</strong> Your Spotify access token is temporarily stored in your browser's local storage to maintain your login session. A running game (team names, timelines, songs played) is kept there too, so a page reload doesn't end it.
                </li>
                <li>
                  <strong>Session Data:</strong> Playlist and track information is kept in your browser's memory only while you're using the app.
                </li>
                <li>
                  <strong>No Server Storage:</strong> We don't have a backend database. No personal data is stored on our servers.
                </li>
                <li>
                  <strong>Automatic Cleanup:</strong> All data is automatically cleared when you log out or close your browser.
                </li>
              </ul>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">Your Rights & Control</h3>
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
              <p className="mb-3 text-gray-300">You have complete control over your data:</p>
              <ul className="space-y-2 text-gray-300">
                <li className="flex items-start space-x-2">
                  <span className="text-blue-400 mt-1">•</span>
                  <span><strong>Revoke Access:</strong> Click "Logout" in the app to immediately remove all data</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-400 mt-1">•</span>
                  <span><strong>Spotify Settings:</strong> Remove app access in your Spotify account settings</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-400 mt-1">•</span>
                  <span><strong>Browser Data:</strong> Clear your browser's local storage to remove all traces</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-400 mt-1">•</span>
                  <span><strong>No Account Needed:</strong> We don't create user accounts, so there's nothing to delete on our end</span>
                </li>
              </ul>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">Third-Party Services</h3>
            <div className="bg-gray-700 rounded-lg p-4">
              <p className="mb-3 text-gray-300">This app integrates with:</p>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <strong>Spotify:</strong> For authentication and accessing your music data. 
                  Spotify's privacy policy applies to their services: 
                  <a href="https://www.spotify.com/privacy" target="_blank" rel="noopener noreferrer" className="text-[#18d860] hover:underline ml-1">
                    spotify.com/privacy
                  </a>
                </li>
              </ul>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">Contact & Questions</h3>
            <div className="bg-gray-700 rounded-lg p-4">
              <p className="text-gray-300 mb-2">
                This is a personal project created for entertainment purposes.
              </p>
              <p className="text-gray-300">
                If you have questions about this privacy policy or data handling, 
                you can revoke access anytime through the app or your Spotify settings.
              </p>
            </div>
          </section>

          <section className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-white">Changes to This Policy</h3>
            <div className="bg-gray-700 rounded-lg p-4">
              <p className="text-gray-300">
                We may update this privacy policy from time to time. Any changes will be reflected 
                on this page with an updated "Last updated" date. Since we don't store user data, 
                changes will primarily relate to how we describe our data practices.
              </p>
            </div>
          </section>

          <div className="border-t border-gray-600 pt-6 mt-8">
            <p className="text-sm text-gray-400 text-center">
              This app is not affiliated with Spotify AB. Spotify is a registered trademark of Spotify AB.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Privacy;