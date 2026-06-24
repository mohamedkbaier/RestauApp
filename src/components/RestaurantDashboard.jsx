import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['Pizza', 'Sandwich', 'Plats', 'Boissons'];

const RestaurantDashboard = () => {
    const { user, token, logout } = useAuth();
    const [dishes, setDishes] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingId, setEditingId] = useState(null); // Track which item is being edited
    const [imageFile, setImageFile] = useState(null); // For image upload

    // Form State
    const [newItem, setNewItem] = useState({
        name: '',
        description: '',
        price: '',
        image_url: ''
    });

    useEffect(() => {
        fetchDishes();
    }, []);

    const fetchDishes = async () => {
        try {
            const res = await fetch(`http://localhost:3000/api/dishes?restaurantId=${user.id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) setDishes(data);
        } catch (error) {
            console.error("Error fetching dishes:", error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const isEdit = !!editingId;

        let finalImageUrl = newItem.image_url;

        // Upload image if a new file was selected
        if (imageFile) {
            console.log('Uploading image...');
            const formData = new FormData();
            formData.append('image', imageFile);

            try {
                const uploadRes = await fetch('http://localhost:3000/api/upload', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                });

                if (uploadRes.ok) {
                    const uploadData = await uploadRes.json();
                    finalImageUrl = uploadData.imageUrl;
                    console.log('Image uploaded successfully:', finalImageUrl);
                } else {
                    alert("Erreur lors de l'upload de l'image");
                    return;
                }
            } catch (error) {
                console.error('Upload error:', error);
                alert("Erreur lors de l'upload de l'image");
                return;
            }
        }

        const url = isEdit
            ? `http://localhost:3000/api/dishes/${editingId}`
            : 'http://localhost:3000/api/dishes';

        const method = isEdit ? 'PUT' : 'POST';

        console.log('Submitting:', { method, url, isEdit, editingId });
        console.log('Data:', { ...newItem, price: parseFloat(newItem.price), category: selectedCategory, image_url: finalImageUrl });

        try {
            const res = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newItem,
                    price: parseFloat(newItem.price),
                    category: selectedCategory,
                    image_url: finalImageUrl
                })
            });

            console.log('Response status:', res.status);

            if (res.ok) {
                const data = await res.json();
                console.log('Success:', data);
                setShowAddForm(false);
                setEditingId(null);
                setImageFile(null);
                setNewItem({ name: '', description: '', price: '', image_url: '' });
                fetchDishes(); // Refresh list
            } else {
                const error = await res.json();
                console.error('Error response:', error);
                alert("Erreur lors de l'opération");
            }
        } catch (error) {
            console.error('Fetch error:', error);
        }
    };

    const handleEditClick = (dish) => {
        setEditingId(dish.id);
        setNewItem({
            name: dish.name,
            description: dish.description,
            price: dish.price,
            image_url: dish.image_url || ''
        });
        setShowAddForm(true);
    };

    const handleCancel = () => {
        setShowAddForm(false);
        setEditingId(null);
        setImageFile(null);
        setNewItem({ name: '', description: '', price: '', image_url: '' });
    };

    const handleDelete = async (dishId) => {
        if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce plat ?')) return;

        console.log('Deleting dish:', dishId);

        try {
            const res = await fetch(`http://localhost:3000/api/dishes/${dishId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            console.log('Delete response status:', res.status);

            if (res.ok) {
                const data = await res.json();
                console.log('Delete success:', data);
                fetchDishes(); // Refresh list
            } else {
                const error = await res.json();
                console.error('Delete error:', error);
                alert("Erreur lors de la suppression");
            }
        } catch (error) {
            console.error('Delete fetch error:', error);
        }
    };

    const filteredDishes = dishes.filter(d => d.category === selectedCategory);

    return (
        <div className="fade-in">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <div>
                    <h1 style={{ color: 'var(--primary)' }}>Tableau de Bord</h1>
                    <p>Bienvenue, {user.username} (Restaurant)</p>
                </div>
                <button onClick={logout} className="btn-outline">Déconnexion</button>
            </header>

            {!selectedCategory ? (
                <div className="container">
                    <h2 style={{ marginBottom: '20px' }}>Gérer votre Carte</h2>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: '20px'
                    }}>
                        {CATEGORIES.map(cat => (
                            <div
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className="card"
                                style={{
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    padding: '40px 20px',
                                    transition: 'transform 0.2s',
                                    border: '2px solid transparent'
                                }}
                                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
                                onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
                            >
                                <h3 style={{ fontSize: '1.5rem', color: 'var(--text)' }}>{cat}</h3>
                                <p style={{ color: 'var(--text-light)' }}>{dishes.filter(d => d.category === cat).length} articles</p>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="container">
                    <button
                        onClick={() => { setSelectedCategory(null); handleCancel(); }}
                        style={{ background: 'none', border: 'none', marginBottom: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                        ← Retour aux catégories
                    </button>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2>{selectedCategory}</h2>
                        <button className="btn" onClick={() => { setEditingId(null); setNewItem({ name: '', description: '', price: '', image_url: '' }); setShowAddForm(true); }}>+ Ajouter un élément</button>
                    </div>

                    {showAddForm && (
                        <div className="card" style={{ marginBottom: '30px', border: '1px solid var(--primary)' }}>
                            <h3>{editingId ? 'Modifier le plat' : `Nouvel ajout dans ${selectedCategory}`}</h3>
                            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <input
                                    placeholder="Nom du plat"
                                    value={newItem.name}
                                    onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                                    required
                                    style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                                />
                                <textarea
                                    placeholder="Description"
                                    value={newItem.description}
                                    onChange={e => setNewItem({ ...newItem, description: e.target.value })}
                                    style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                                />
                                <input
                                    type="number"
                                    step="0.01"
                                    placeholder="Prix (€)"
                                    value={newItem.price}
                                    onChange={e => setNewItem({ ...newItem, price: e.target.value })}
                                    required
                                    style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                                />
                                <div>
                                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Image du plat</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => setImageFile(e.target.files[0])}
                                        style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', width: '100%' }}
                                    />
                                    {imageFile && <p style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginTop: '5px' }}>Fichier sélectionné: {imageFile.name}</p>}
                                    {!imageFile && newItem.image_url && <p style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginTop: '5px' }}>Image actuelle conservée</p>}
                                </div>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button type="submit" className="btn">{editingId ? 'Mettre à jour' : 'Ajouter'}</button>
                                    <button type="button" onClick={handleCancel} className="btn-outline">Annuler</button>
                                </div>
                            </form>
                        </div>
                    )}

                    <div className="grid">
                        {filteredDishes.length === 0 ? (
                            <p style={{ color: 'var(--text-light)' }}>Aucun article dans cette catégorie.</p>
                        ) : (
                            filteredDishes.map(dish => (
                                <div key={dish.id} className="card">
                                    {dish.image_url && <img src={dish.image_url} alt={dish.name} style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />}
                                    <div style={{ marginTop: '10px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <strong>{dish.name}</strong>
                                                <p style={{ fontSize: '0.9rem', color: 'var(--text-light)', marginTop: '5px' }}>{dish.description}</p>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <span style={{ color: 'var(--primary)', fontWeight: 'bold', display: 'block' }}>{parseFloat(dish.price).toFixed(2)}€</span>
                                                <div style={{ display: 'flex', gap: '5px', marginTop: '8px' }}>
                                                    <button
                                                        onClick={() => handleEditClick(dish)}
                                                        style={{
                                                            fontSize: '0.8rem',
                                                            padding: '4px 8px',
                                                            background: 'var(--secondary)',
                                                            color: 'white',
                                                            border: 'none',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        Modifier
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(dish.id)}
                                                        style={{
                                                            fontSize: '0.8rem',
                                                            padding: '4px 8px',
                                                            background: '#dc3545',
                                                            color: 'white',
                                                            border: 'none',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        Supprimer
                                                    </button>
                                                </div>
                                            </div>        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div >
    );
};

export default RestaurantDashboard;
