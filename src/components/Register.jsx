import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Register = ({ onSwitchToLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('client');
    const [phone, setPhone] = useState('');
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const { login } = useAuth();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccessMsg('');

        try {
            // Normalize 'client' role to lowercase just in case
            const roleToSend = role;

            const response = await fetch('http://localhost:3000/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role: roleToSend, phone }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Erreur d'inscription");
            }

            if (data.pendingApproval) {
                setSuccessMsg(`Inscription réussie ! Votre compte ${role === 'restaurant' ? 'Restaurant' : 'Livreur'} est en attente de validation par un administrateur. Vous serez contacté sous peu.`);
                setLoading(false);
                return;
            }

            // Auto login if no approval needed (clients)
            const loginResp = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });
            const loginData = await loginResp.json();

            if (loginResp.ok) {
                login(loginData.token, loginData.user);
            } else {
                onSwitchToLogin();
            }

        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    if (successMsg) {
        return (
            <div className="fade-in container" style={{ height: '80vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' }}>
                <div style={{ color: '#4CAF50', fontSize: '48px', marginBottom: '20px' }}>⏳</div>
                <h2 style={{ marginBottom: '16px' }}>En attente de validation</h2>
                <p style={{ lineHeight: '1.6', color: '#666', marginBottom: '32px' }}>{successMsg}</p>
                <button onClick={onSwitchToLogin} className="btn">Retour à la connexion</button>
            </div>
        );
    }

    return (
        <div className="fade-in container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
            <h1 style={{ marginBottom: '32px', color: 'var(--primary)' }}>Inscription</h1>

            <form onSubmit={handleSubmit} style={{ width: '100%' }}>
                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Type de compte</label>
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'white', fontSize: '16px' }}
                    >
                        <option value="client">Client (Mangeur)</option>
                        <option value="restaurant">Restaurant (Vendeur)</option>
                        <option value="delivery">Livreur</option>
                    </select>
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Nom d'utilisateur</label>
                    <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
                    />
                </div>

                {(role === 'restaurant' || role === 'delivery') && (
                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Numéro de téléphone</label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                            placeholder="06 12 34 56 78"
                            style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
                        />
                    </div>
                )}

                <div style={{ marginBottom: '24px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Mot de passe</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
                    />
                </div>

                {error && <p style={{ color: 'red', marginBottom: '16px' }}>{error}</p>}

                <button type="submit" className="btn" disabled={loading}>
                    {loading ? 'Inscription...' : "S'inscrire"}
                </button>
            </form>

            <p style={{ marginTop: '24px', textAlign: 'center' }}>
                Déjà un compte ? <button onClick={onSwitchToLogin} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 'bold', cursor: 'pointer' }}>Se connecter</button>
            </p>
        </div>
    );
};

export default Register;
