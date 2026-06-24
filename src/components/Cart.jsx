import React from 'react';

const Cart = ({ items, onRemove, onCheckout, onBack }) => {
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    return (
        <div className="fade-in container" style={{ paddingBottom: '100px' }}>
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
                <h2>Votre Panier</h2>
            </header>

            {items.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '40px', color: 'var(--text-light)' }}>
                    <p>Votre panier est vide</p>
                </div>
            ) : (
                <div className="cart-items">
                    {items.map((item) => (
                        <div key={item.id} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '16px',
                            background: 'var(--surface)',
                            marginBottom: '12px',
                            borderRadius: 'var(--radius)',
                            boxShadow: 'var(--shadow)'
                        }}>
                            <div>
                                <h4 style={{ marginBottom: '4px' }}>{item.name}</h4>
                                <div style={{ color: 'var(--primary)', fontWeight: '600' }}>
                                    {item.price.toFixed(2)}€ x {item.quantity}
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{ fontWeight: 'bold' }}>{(item.price * item.quantity).toFixed(2)}€</span>
                                <button
                                    onClick={() => onRemove(item)}
                                    style={{
                                        color: '#ff4444',
                                        background: 'none',
                                        border: 'none',
                                        fontSize: '20px',
                                        cursor: 'pointer'
                                    }}
                                >×</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {items.length > 0 && (
                <div className="bottom-bar">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '18px', fontWeight: 'bold' }}>
                        <span>Total</span>
                        <span>{total.toFixed(2)}€</span>
                    </div>
                    <button className="btn" onClick={onCheckout}>
                        Payer maintenant
                    </button>
                </div>
            )}
        </div>
    );
};

export default Cart;
