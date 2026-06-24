import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const RestaurantList = ({ onSelectRestaurant, onLogout, onHistory, cartCount, onCart }) => {
    const [restaurants, setRestaurants] = useState([]);
    const [loading, setLoading] = useState(true);
    const { token, user } = useAuth();

    useEffect(() => {
        fetch('http://localhost:3000/api/restaurants', {
            headers: { 'Authorization': `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(data => {
                setRestaurants(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [token]);

    return (
        <div className="fade-in">
            <header>
                <div>
                    <h1 style={{ color: 'var(--primary)' }}>Gourmet App</h1>
                    <p style={{ fontSize: '14px' }}>Bonjour, {user.username}</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={onHistory}
                        style={{
                            background: 'none',
                            border: '1px solid var(--border)',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius)',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        Historique
                    </button>
                    <button
                        onClick={onLogout}
                        style={{
                            background: 'none',
                            border: '1px solid var(--border)',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius)',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        Déconnexion
                    </button>
                    <div
                        onClick={onCart}
                        style={{
                            position: 'relative',
                            cursor: 'pointer',
                            background: 'var(--secondary)',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius)',
                            color: 'white'
                        }}
                    >
                        Panier
                        {cartCount > 0 && (
                            <span style={{
                                position: 'absolute',
                                top: '-8px',
                                right: '-8px',
                                background: 'var(--primary)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '20px',
                                height: '20px',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold'
                            }}>
                                {cartCount}
                            </span>
                        )}
                    </div>
                </div>
            </header>

            <main className="container" style={{ paddingBottom: '80px' }}>
                <h2 style={{ marginBottom: '20px' }}>Restaurants Disponibles</h2>

                {loading ? (
                    <p>Chargement des restaurants...</p>
                ) : restaurants.length === 0 ? (
                    <p>Aucun restaurant disponible pour le moment.</p>
                ) : (
                    <div style={{ display: 'grid', gap: '16px' }}>
                        {restaurants.map(resto => (
                            <div key={resto.id} style={{
                                background: 'white',
                                borderRadius: 'var(--radius)',
                                boxShadow: 'var(--shadow)',
                                padding: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between'
                            }}>
                                <div>
                                    <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>{resto.username}</h3>
                                    <p style={{ color: '#666', fontSize: '14px' }}>🍽️ Cuisine variée</p>
                                </div>
                                <button
                                    className="btn"
                                    style={{ width: 'auto', padding: '10px 20px' }}
                                    onClick={() => onSelectRestaurant(resto)}
                                >
                                    Voir le Menu
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default RestaurantList;
