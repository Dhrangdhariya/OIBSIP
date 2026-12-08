import { useEffect, useState } from 'react';
import adminClient from '../../api/adminClient';

const CATEGORY_LABELS = {
  base: 'Pizza bases',
  sauce: 'Sauces',
  cheese: 'Cheeses',
  vegetable: 'Vegetables',
  dip: 'Dips & sides',
};

function InventoryRow({ item, onSaved }) {
  const [stock, setStock] = useState(item.stock);
  const [price, setPrice] = useState(item.price);
  const [threshold, setThreshold] = useState(item.lowStockThreshold);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const isLow = item.stock <= item.lowStockThreshold;

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const { data } = await adminClient.patch(`/admin/inventory/${item._id}`, {
        stock: Number(stock),
        price: Number(price),
        lowStockThreshold: Number(threshold),
      });
      onSaved(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  return (
    <tr className={isLow ? 'row-low-stock' : ''}>
      <td>{item.name}</td>
      <td>
        <input
          type="number"
          min={0}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="inline-input"
        />
      </td>
      <td>
        <input
          type="number"
          min={0}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="inline-input"
        />
      </td>
      <td>
        <input
          type="number"
          min={0}
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          className="inline-input"
        />
      </td>
      <td>{isLow ? <span className="badge badge-low">Low stock</span> : <span className="badge badge-ok">OK</span>}</td>
      <td>
        <button type="button" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        {error && <span className="inline-error">{error}</span>}
      </td>
    </tr>
  );
}

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminClient.get('/admin/inventory').then((res) => setInventory(res.data));
    setLoading(false);
  }, []);

  function handleItemSaved(category, updatedItem) {
    setInventory((prev) => ({
      ...prev,
      [category]: prev[category].map((i) => (i._id === updatedItem._id ? updatedItem : i)),
    }));
  }

  if (loading || !inventory) return <p className="page-status">Loading inventory…</p>;

  return (
    <div className="admin-inventory">
      <h1>Inventory</h1>
      {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
        <section key={category} className="inventory-section">
          <h2>{label}</h2>
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Stock</th>
                <th>Price (₹ add-on)</th>
                <th>Low stock threshold</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {inventory[category].map((item) => (
                <InventoryRow
                  key={item._id}
                  item={item}
                  onSaved={(updated) => handleItemSaved(category, updated)}
                />
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
