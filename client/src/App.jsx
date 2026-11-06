import { useState } from 'react';
import Button from './components/common/Button';
import Input from './components/common/Input';
import { useTheme } from './context/ThemeContext';
import './App.css';

// A test page for the theme, Button and Input. Step 2.5 replaces it with the routes.
function App() {
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState('');

  return (
    <main className="preview">
      <h1>MapMyDay</h1>
      <p className="preview-note">Current theme: {theme}</p>

      <Button onClick={toggleTheme}>Switch to {theme === 'dark' ? 'light' : 'dark'} mode</Button>

      <section className="preview-card">
        <h2>Buttons</h2>
        <div className="preview-row">
          <Button>Save</Button>
          <Button variant="secondary">Cancel</Button>
          <Button variant="danger">Delete</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section className="preview-card">
        <h2>Inputs</h2>
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        <Input label="Email" type="email" defaultValue="not-an-email" error="Enter a valid email" />
      </section>
    </main>
  );
}

export default App;
