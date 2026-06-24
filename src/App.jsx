import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import DishCard from './components/DishCard';
import Cart from './components/Cart';
import Payment from './components/Payment';
import Login from './components/Login';
import Register from './components/Register';
import History from './components/History';
import AdminDashboard from './components/AdminDashboard';
import DeliveryDashboard from './components/DeliveryDashboard';
import RestaurantList from './components/RestaurantList';
import RestaurantDashboard from './components/RestaurantDashboard'; // New

const RestaurantApp = () => {
  const { user, token, logout } = useAuth();
  const [view, setView] = useState('restaurants');
  const [cart, setCart] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(false);

  // Auth Flow
  if (!user) {
    if (view === 'register') {
      return <Register onSwitchToLogin={() => setView('login')} />;
    }
    return <Login onSwitchToRegister={() => setView('register')} />;
  }

  // Admin Flow
  if (user.role === 'admin') {
    return <AdminDashboard onLogout={logout} />;
  }

  // Restaurant (Vendor) Flow
  if (user.role === 'restaurant') {
    return <RestaurantDashboard />;
  }

  // Delivery Flow
  if (user.role === 'delivery') {
    return <DeliveryDashboard onLogout={logout} />;
  }

  const addToCart = (dish) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === dish.id);
      if (existing) {
        return prev.map(item =>
          item.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...dish, quantity: 1 }];
    });
  };

  const removeFromCart = (dish) => {
    setCart(prev => prev.filter(item => item.id !== dish.id));
  };

  const clearCart = () => {
    setCart([]);
    setView('restaurants'); // Return to list after order? Or menu? Let's go to restaurants.
  };

  const cartTotal = cart.reduce((sum, item) => parseFloat(sum + (parseFloat(item.price) * item.quantity)), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSelectRestaurant = (resto) => {
    setSelectedRestaurant(resto);
    setView('menu');
    fetchDishes(resto.id);
  };

  const fetchDishes = async (restaurantId) => {
    setLoadingMenu(true);
    try {
      const res = await fetch(`http://localhost:3000/api/dishes?restaurantId=${restaurantId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        // Ensure price is a number
        setMenuItems(data.map(d => ({ ...d, price: parseFloat(d.price) })));
      } else {
        setMenuItems([]);
      }
    } catch (e) {
      console.error("Error fetching dishes:", e);
    } finally {
      setLoadingMenu(false);
    }
  };

  return (
    <>
      {view === 'restaurants' && (
        <RestaurantList
          onSelectRestaurant={handleSelectRestaurant}
          onLogout={logout}
          onHistory={() => setView('history')}
          cartCount={cartCount}
          onCart={() => setView('cart')}
        />
      )}

      {view === 'menu' && (
        <div className="fade-in">
          <header>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button onClick={() => {
                if (selectedCategory) {
                  setSelectedCategory(null);
                } else {
                  setView('restaurants');
                  setMenuItems([]);
                }
              }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}>←</button>
              <div>
                <h1 style={{ color: 'var(--primary)' }}>
                  {selectedRestaurant ? selectedRestaurant.username : "Menu"}
                  {selectedCategory && <span style={{ fontWeight: '300', fontSize: '0.8em' }}> &gt; {selectedCategory}</span>}
                </h1>
                <p style={{ fontSize: '14px' }}>Bonjour, {user.username}</p>
              </div>
            </div>

            <div
              onClick={() => setView('cart')}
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
          </header>

          <main className="container" style={{ paddingBottom: '80px' }}>
            {loadingMenu ? <p>Chargement du menu...</p> : (
              <>
                {!selectedCategory ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '20px',
                    marginTop: '20px'
                  }}>
                    {['Pizza', 'Sandwich', 'Plats', 'Boissons'].map(cat => {
                      const count = menuItems.filter(d => d.category === cat).length;
                      return (
                        <div
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className="card"
                          style={{
                            textAlign: 'center',
                            cursor: 'pointer',
                            padding: '30px 20px',
                            transition: 'transform 0.2s',
                            border: '2px solid transparent'
                          }}
                          onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                          onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
                        >
                          <h3 style={{ fontSize: '1.5rem', color: 'var(--text)' }}>{cat}</h3>
                          <p style={{ color: 'var(--text-light)' }}>{count} choix</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid fade-in">
                    {menuItems.filter(item => item.category === selectedCategory).length === 0 ? (
                      <p>Aucun plat dans cette catégorie.</p>
                    ) : (
                      menuItems.filter(item => item.category === selectedCategory).map(item => (
                        <DishCard key={item.id} dish={item} onAdd={addToCart} />
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </main>

          {cartCount > 0 && (
            <div className="bottom-bar">
              <button className="btn" onClick={() => setView('cart')}>
                Voir le panier ({cartTotal.toFixed(2)}€)
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'cart' && (
        <Cart
          items={cart}
          onRemove={removeFromCart}
          onCheckout={() => setView('payment')}
          onBack={() => setView('menu')}
        />
      )}

      {view === 'payment' && (
        <Payment
          total={cartTotal}
          cartItems={cart}
          onPay={clearCart}
          onBack={() => setView('cart')}
        />
      )}

      {view === 'history' && (
        <History onBack={() => setView('restaurants')} />
      )}
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <RestaurantApp />
    </AuthProvider>
  );
}
