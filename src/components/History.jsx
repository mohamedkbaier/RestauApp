import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const History = ({ onBack }) => {
    const [orders, setOrders] = useState([]);
    const { token } = useAuth();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('http://localhost:3000/api/orders', {
            headers: { 'Authorization': `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(data => {
                setOrders(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [token]);

    return (
        <div className="fade-in container" style={{ paddingBottom: '80px' }}>
            <header style={{
                position: 'static',
                padding: '0 0 20px 0',
                boxShadow: 'none',
                background: 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
            }}>
                <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}>←</button>
                <h2>Historique</h2>
            </header>

            {loading ? (
                <p>Chargement...</p>
            ) : orders.length === 0 ? (
                <p>Aucune commande passée.</p>
            ) : (
                <div className="history-list">
                    {orders.map(order => (
                        <div key={order.id} style={{
                            background: 'var(--surface)',
                            padding: '16px',
                            borderRadius: 'var(--radius)',
                            marginBottom: '16px',
                            boxShadow: 'var(--shadow)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <span style={{ fontWeight: 'bold' }}>Commande #{order.id}</span>
                                <span style={{ color: 'var(--text-light)' }}>
                                    {new Date(order.date).toLocaleDateString()}
                                </span>
                            </div>
                            <div style={{ marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
                                {order.items.map((item, idx) => (
                                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '4px' }}>
                                        <span>{item.quantity}x {item.dish_name}</span>
                                        <span>{(item.price * item.quantity).toFixed(2)}€</span>
                                    </div>
                                ))}
                            </div>
                            <div style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '18px', color: 'var(--primary)' }}>
                                Total: {Number(order.total).toFixed(2)}€
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default History;
