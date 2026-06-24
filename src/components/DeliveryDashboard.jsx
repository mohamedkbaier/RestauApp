import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const DeliveryDashboard = ({ onLogout }) => {
    const { token, user } = useAuth();
    const [isAvailable, setIsAvailable] = useState(true);
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        // Fetch current availability status
        fetchAvailability();
        // Fetch assigned orders
        fetchOrders();
    }, []);

    const fetchAvailability = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/delivery/availability', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setIsAvailable(data.is_available);
        } catch (err) {
            console.error(err);
        }
    };

    const toggleAvailability = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/delivery/availability', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ is_available: !isAvailable })
            });
            if (res.ok) {
                setIsAvailable(!isAvailable);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchOrders = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/delivery/orders', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setOrders(data);
            } else {
                setOrders([]);
            }
        } catch (err) {
            console.error(err);
            setOrders([]);
        }
    };

    const handleAccept = async (orderId) => {
        try {
            const res = await fetch(`http://localhost:3000/api/delivery/accept/${orderId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) fetchOrders();
        } catch (error) {
            console.error(error);
        }
    };

    const handleComplete = async (orderId) => {
        if (!window.confirm('Confirmer la livraison ?')) return;
        try {
            const res = await fetch(`http://localhost:3000/api/delivery/complete/${orderId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) fetchOrders();
        } catch (error) {
            console.error(error);
        }
    };

    const pendingOrders = orders.filter(o => o.status === 'pending');
    const myOrders = orders.filter(o => o.status === 'accepted');

    return (
        <div className="fade-in container">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <div>
                    <h1 style={{ color: 'var(--primary)' }}>Espace Livreur</h1>
                    <p>Bienvenue, {user.username}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>Statut: </span>
                        <button
                            onClick={toggleAvailability}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '20px',
                                border: 'none',
                                background: isAvailable ? '#4CAF50' : '#dc3545',
                                color: 'white',
                                cursor: 'pointer',
                                fontWeight: 'bold'
                            }}
                        >
                            {isAvailable ? '🟢 Disponible' : '🔴 Indisponible'}
                        </button>
                    </div>
                    <button onClick={onLogout} className="btn-outline">Déconnexion</button>
                </div>
            </header>

            <section style={{ marginBottom: '40px' }}>
                <h2 style={{ marginBottom: '20px' }}>Vos Courses en Cours</h2>
                {myOrders.length === 0 ? (
                    <p style={{ color: 'var(--text-light)' }}>Aucune course en cours.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {myOrders.map(order => (
                            <div key={order.id} className="card" style={{ borderLeft: '4px solid #1976d2' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                    <h3>Commande #{order.id} - <span style={{ color: '#1976d2' }}>En cours</span></h3>
                                    <span style={{ fontWeight: 'bold' }}>{order.total}€</span>
                                </div>
                                <p><strong>Client:</strong> {order.client_name} ({order.client_phone})</p>
                                <div style={{ margin: '10px 0' }}>
                                    {order.items.map(item => (
                                        <div key={item.id}>• {item.quantity}x {item.dish_name}</div>
                                    ))}
                                </div>
                                <button onClick={() => handleComplete(order.id)} className="btn" style={{ width: '100%', marginTop: '10px' }}>
                                    ✅ Marquer comme Livré
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 style={{ marginBottom: '20px' }}>Commandes Disponibles</h2>
                {!isAvailable ? (
                    <div className="card" style={{ textAlign: 'center', background: '#ffebee', color: '#c62828' }}>
                        Vous devez être "Disponible" pour voir les nouvelles commandes.
                    </div>
                ) : pendingOrders.length === 0 ? (
                    <p style={{ color: 'var(--text-light)' }}>Aucune nouvelle commande disponible.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {pendingOrders.map(order => (
                            <div key={order.id} className="card">
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                    <h3>Commande #{order.id}</h3>
                                    <span style={{ fontWeight: 'bold' }}>{order.total}€</span>
                                </div>
                                <p><strong>Client:</strong> {order.client_name ? order.client_name : 'Client'}</p>
                                <div style={{ margin: '10px 0' }}>
                                    {order.items.map(item => (
                                        <div key={item.id}>• {item.quantity}x {item.dish_name}</div>
                                    ))}
                                </div>
                                <button onClick={() => handleAccept(order.id)} className="btn" style={{ width: '100%', marginTop: '10px', background: '#28a745' }}>
                                    🚀 Accepter la Course
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default DeliveryDashboard;
