import React from 'react';

const DishCard = ({ dish, onAdd }) => {
  return (
    <div className="dish-card" style={{
      background: 'var(--surface)',
      borderRadius: 'var(--radius)',
      padding: '12px',
      marginBottom: '16px',
      boxShadow: 'var(--shadow)',
      display: 'flex',
      gap: '16px',
      alignItems: 'center'
    }}>
      <div className="image-placeholder" style={{
        width: '80px',
        height: '80px',
        background: dish.image_url ? `url(${dish.image_url})` : '#eee',
        borderRadius: 'var(--radius-sm)',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}></div>

      <div style={{ flex: 1 }}>
        <h3 style={{ marginBottom: '4px' }}>{dish.name}</h3>
        <p style={{ fontSize: '14px', marginBottom: '8px', lineHeight: '1.2' }}>{dish.description}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '18px' }}>
            {dish.price.toFixed(2)}€
          </span>
          <button
            onClick={() => onAdd(dish)}
            style={{
              background: 'var(--secondary)',
              color: 'white',
              border: 'none',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              fontSize: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
};

export default DishCard;
