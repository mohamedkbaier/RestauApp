import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const AdminDashboard = ({ onLogout }) => {
    const { token } = useAuth();
    const [pendingRestaurants, setPendingRestaurants] = useState([]);
    const [allRestaurants, setAllRestaurants] = useState([]);
    const [deliveryUsers, setDeliveryUsers] = useState([]);
    const [view, setView] = useState('pending'); // 'pending', 'all', 'delivery'

    useEffect(() => {
        fetchPending();
        fetchAllRestaurants();
        fetchDeliveryUsers();
    }, []);

    const fetchPending = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/admin/pending', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setPendingRestaurants(data);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchAllRestaurants = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/admin/restaurants', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setAllRestaurants(data);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchDeliveryUsers = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/admin/delivery-users', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setDeliveryUsers(data);
            } else {
                console.error("Expected array but got:", data);
                setDeliveryUsers([]);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleVerify = async (user) => {
        const roleName = user.role === 'restaurant' ? 'le restaurant' : 'le livreur';
        if (!window.confirm(`Avez-vous appelé ${roleName} "${user.username}" pour vérifier ?`)) return;

        try {
            const res = await fetch(`http://localhost:3000/api/admin/verify/${user.id}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                fetchPending();
                fetchAllRestaurants();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer "${name}" ?`)) return;

        try {
            const res = await fetch(`http://localhost:3000/api/admin/user/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                alert('Utilisateur supprimé avec succès');
                fetchPending();
                fetchAllRestaurants();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleMessage = async (name, phone) => {
        const message = prompt(`Message pour ${name} (${phone}) :`);
        if (!message) return;

        try {
            const res = await fetch('http://localhost:3000/api/admin/send-sms', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ phone, message })
            });

            if (res.ok) {
                alert(`SMS envoyé avec succès à ${name} !`);
            } else {
                const error = await res.json();
                alert(`Erreur: ${error.error}`);
            }
        } catch (error) {
            console.error(error);
            alert('Erreur lors de l\'envoi du SMS');
        }
    };

    return (
        <div className="fade-in">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <div>
                    <h1 style={{ color: 'var(--primary)' }}>Dashboard Admin</h1>
                    <p>Gestion des restaurants</p>
                </div>
                <button onClick={onLogout} className="btn-outline">Déconnexion</button>
            </header>

            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <button
                    className={view === 'pending' ? 'btn' : 'btn-outline'}
                    onClick={() => setView('pending')}
                >
                    En attente ({pendingRestaurants.length})
                </button>
                <button
                    className={view === 'all' ? 'btn' : 'btn-outline'}
                    onClick={() => setView('all')}
                >
                    Restaurants ({allRestaurants.length})
                </button>
                <button
                    className={view === 'delivery' ? 'btn' : 'btn-outline'}
                    onClick={() => setView('delivery')}
                >
                    Livreurs ({deliveryUsers.length})
                </button>
            </div>

            {view === 'pending' && (
                <div className="container">
                    <h2 style={{ marginBottom: '20px' }}>Comptes en attente de validation</h2>
                    {pendingRestaurants.length === 0 ? (
                        <p style={{ color: 'var(--text-light)' }}>Aucune demande en attente</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {pendingRestaurants.map(user => (
                                <div key={user.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <h3>{user.username}</h3>
                                            <span style={{
                                                padding: '4px 8px',
                                                borderRadius: '4px',
                                                background: user.role === 'restaurant' ? '#e3f2fd' : '#fff3e0',
                                                color: user.role === 'restaurant' ? '#1976d2' : '#f57c00',
                                                fontSize: '0.8rem',
                                                fontWeight: 'bold'
                                            }}>
                                                {user.role === 'restaurant' ? 'Restaurant' : 'Livreur'}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '0.9rem', color: 'var(--text-light)' }}>
                                            📞 {user.phone} • Inscrit le {new Date(user.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button onClick={() => handleMessage(user.username, user.phone)} className="btn-outline">
                                            Message
                                        </button>
                                        <button onClick={() => handleVerify(user)} className="btn">
                                            Valider
                                        </button>
                                        <button onClick={() => handleDelete(user.id, user.username)} style={{
                                            background: '#dc3545',
                                            color: 'white',
                                            border: 'none',
                                            padding: '8px 16px',
                                            borderRadius: 'var(--radius-sm)',
                                            cursor: 'pointer'
                                        }}>
                                            Supprimer
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {view === 'all' && (
                <div className="container">
                    <h2 style={{ marginBottom: '20px' }}>Tous les restaurants</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        {allRestaurants.map(resto => (
                            <div key={resto.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h3>
                                        {resto.username}
                                        {resto.is_verified ? (
                                            <span style={{ marginLeft: '10px', fontSize: '0.8rem', background: '#28a745', color: 'white', padding: '2px 8px', borderRadius: '4px' }}>
                                                ✓ Vérifié
                                            </span>
                                        ) : (
                                            <span style={{ marginLeft: '10px', fontSize: '0.8rem', background: '#ffc107', color: 'black', padding: '2px 8px', borderRadius: '4px' }}>
                                                ⏳ En attente
                                            </span>
                                        )}
                                        <span style={{
                                            marginLeft: '10px',
                                            padding: '2px 8px',
                                            borderRadius: '4px',
                                            background: resto.role === 'restaurant' ? '#e3f2fd' : '#fff3e0',
                                            color: resto.role === 'restaurant' ? '#1976d2' : '#f57c00',
                                            fontSize: '0.8rem',
                                            fontWeight: 'bold'
                                        }}>
                                            {resto.role === 'restaurant' ? 'Restaurant' : 'Livreur'}
                                        </span>
                                    </h3>
                                    <p style={{ fontSize: '0.9rem', color: 'var(--text-light)' }}>
                                        📞 {resto.phone} • Inscrit le {new Date(resto.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button onClick={() => handleMessage(resto.username, resto.phone)} className="btn-outline">
                                        Message
                                    </button>
                                    {!resto.is_verified && (
                                        <button onClick={() => handleVerify(resto)} className="btn">
                                            Valider
                                        </button>
                                    )}
                                    <button onClick={() => handleDelete(resto.id, resto.username)} style={{
                                        background: '#dc3545',
                                        color: 'white',
                                        border: 'none',
                                        padding: '8px 16px',
                                        borderRadius: 'var(--radius-sm)',
                                        cursor: 'pointer'
                                    }}>
                                        Supprimer
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )
            }

            {
                view === 'delivery' && (
                    <div className="container">
                        <h2 style={{ marginBottom: '20px' }}>Tous les livreurs</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {deliveryUsers.map(user => (
                                <div key={user.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <h3>
                                            {user.username}
                                            {user.is_verified ? (
                                                <span style={{ marginLeft: '10px', fontSize: '0.8rem', background: '#28a745', color: 'white', padding: '2px 8px', borderRadius: '4px' }}>
                                                    ✓ Vérifié
                                                </span>
                                            ) : (
                                                <span style={{ marginLeft: '10px', fontSize: '0.8rem', background: '#ffc107', color: 'black', padding: '2px 8px', borderRadius: '4px' }}>
                                                    ⏳ En attente
                                                </span>
                                            )}
                                            <span style={{
                                                marginLeft: '10px',
                                                padding: '2px 8px',
                                                borderRadius: '4px',
                                                background: user.is_available ? '#e3f2fd' : '#ffebee',
                                                color: user.is_available ? '#1976d2' : '#c62828',
                                                fontSize: '0.8rem',
                                                fontWeight: 'bold'
                                            }}>
                                                {user.is_available ? '🟢 Disponible' : '🔴 Indisponible'}
                                            </span>
                                        </h3>
                                        <p style={{ fontSize: '0.9rem', color: 'var(--text-light)' }}>
                                            📞 {user.phone} • Inscrit le {new Date(user.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button onClick={() => handleMessage(user.username, user.phone)} className="btn-outline">
                                            Message
                                        </button>
                                        {!user.is_verified && (
                                            <button onClick={() => handleVerify(user)} className="btn">
                                                Valider
                                            </button>
                                        )}
                                        <button onClick={() => handleDelete(user.id, user.username)} style={{
                                            background: '#dc3545',
                                            color: 'white',
                                            border: 'none',
                                            padding: '8px 16px',
                                            borderRadius: 'var(--radius-sm)',
                                            cursor: 'pointer'
                                        }}>
                                            Supprimer
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default AdminDashboard;
