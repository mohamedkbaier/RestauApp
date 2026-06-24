import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Payment = ({ total, cartItems, onPay, onBack }) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { token } = useAuth();

  const [savedCards, setSavedCards] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState('new'); // 'new' or card ID
  const [saveNewCard, setSaveNewCard] = useState(false);

  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [selectedDriverId, setSelectedDriverId] = useState(null);

  // New Card Fields
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  useEffect(() => {
    // Fetch saved cards
    fetch('http://localhost:3000/api/cards', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setSavedCards(data);
      })
      .catch(console.error);

    // Fetch available drivers
    fetch('http://localhost:3000/api/client/delivery-users', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setAvailableDrivers(data);
      })
      .catch(console.error);
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDriverId) {
      alert('Veuillez choisir un livreur.');
      return;
    }
    setLoading(true);

    try {
      // 1. Save Card if requested
      if (selectedCardId === 'new' && saveNewCard) {
        await fetch('http://localhost:3000/api/cards', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            cardNumber,
            brand: 'Visa' // Mock brand detection
          })
        });
      }

      // 2. Create Order
      const response = await fetch('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          total,
          deliveryUserId: selectedDriverId,
          items: cartItems.map(item => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price
          }))
        })
      });

      if (!response.ok) throw new Error('Erreur de paiement');

      setSuccess(true);
      setTimeout(() => {
        onPay();
      }, 2000);

    } catch (err) {
      alert(err.message);
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fade-in container" style={{
        height: '80vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center'
      }}>
        <div style={{
          width: '80px',
          height: '80px',
          background: '#4CAF50',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '40px',
          marginBottom: '24px'
        }}>✓</div>
        <h2>Paiement Réussi !</h2>
        <p>Merci pour votre commande.</p>
      </div>
    );
  }

  return (
    <div className="fade-in container">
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
        <h2>Paiement</h2>
      </header>

      <div style={{
        background: 'linear-gradient(135deg, #1a1a1a 0%, #333 100%)',
        color: 'white',
        padding: '24px',
        borderRadius: 'var(--radius)',
        marginBottom: '32px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.15)'
      }}>
        <p style={{ opacity: 0.7, marginBottom: '8px', color: 'white' }}>Montant à payer</p>
        <h1 style={{ color: 'white', fontSize: '36px' }}>{total.toFixed(2)}€</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ marginBottom: '16px' }}>Choisir un Livreur Disponible</h3>
          {availableDrivers.length === 0 ? (
            <div style={{ padding: '16px', background: '#ffebee', borderRadius: '8px', color: '#c62828' }}>
              Aucun livreur disponible pour le moment.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {availableDrivers.map(driver => (
                <div
                  key={driver.id}
                  onClick={() => setSelectedDriverId(driver.id)}
                  style={{
                    padding: '16px',
                    border: selectedDriverId === driver.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: selectedDriverId === driver.id ? '#fff3e0' : 'white'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{driver.username}</div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>{driver.phone}</div>
                  </div>
                  {selectedDriverId === driver.id && <span style={{ color: 'var(--primary)' }}>✔</span>}
                </div>
              ))}
            </div>
          )}
        </div>
        {savedCards.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '12px', fontWeight: 'bold' }}>Moyen de paiement</label>
            {savedCards.map(card => (
              <div
                key={card.id}
                onClick={() => setSelectedCardId(card.id)}
                style={{
                  padding: '12px',
                  border: selectedCardId === card.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <div style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  border: '1px solid #ccc',
                  background: selectedCardId === card.id ? 'var(--primary)' : 'white'
                }}></div>
                <span>•••• •••• •••• {card.last4}</span>
              </div>
            ))}
            <div
              onClick={() => setSelectedCardId('new')}
              style={{
                padding: '12px',
                border: selectedCardId === 'new' ? '2px solid var(--primary)' : '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <div style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                border: '1px solid #ccc',
                background: selectedCardId === 'new' ? 'var(--primary)' : 'white'
              }}></div>
              <span>Nouvelle Carte</span>
            </div>
          </div>
        )}

        {selectedCardId === 'new' && (
          <>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Titulaire</label>
              <input
                required
                type="text"
                placeholder="Jean Dupont"
                value={cardHolder}
                onChange={e => setCardHolder(e.target.value)}
                style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Numéro de carte</label>
              <input
                required
                type="text"
                placeholder="0000 0000 0000 0000"
                maxLength="19"
                value={cardNumber}
                onChange={e => setCardNumber(e.target.value)}
                style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Expire</label>
                <input
                  required
                  type="text"
                  placeholder="MM/AA"
                  maxLength="5"
                  value={expiry}
                  onChange={e => setExpiry(e.target.value)}
                  style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>CVC</label>
                <input
                  required
                  type="text"
                  placeholder="123"
                  maxLength="3"
                  value={cvc}
                  onChange={e => setCvc(e.target.value)}
                  style={{ width: '100%', padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                id="saveCard"
                checked={saveNewCard}
                onChange={e => setSaveNewCard(e.target.checked)}
                style={{ width: '20px', height: '20px' }}
              />
              <label htmlFor="saveCard">Enregistrer cette carte pour plus tard</label>
            </div>
          </>
        )}

        <button
          type="submit"
          className="btn"
          disabled={loading}
          style={{ opacity: loading ? 0.7 : 1 }}
        >
          {loading ? 'Traitement...' : `Payer ${total.toFixed(2)}€`}
        </button>
      </form>
    </div>
  );
};
export default Payment;
