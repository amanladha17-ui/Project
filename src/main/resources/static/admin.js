// --- (1) AUTHENTICATION & INITIALIZATION ---
const username = sessionStorage.getItem('username');
const userrole = sessionStorage.getItem('userrole');

// Security Check: If not logged in OR is a student, kick them out
if (!username || userrole !== 'admin') {
    sessionStorage.clear();
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('welcome-message').textContent = `Welcome, Admin ${username}!`;
    
    // Nav Listeners
    document.getElementById('nav-lost').addEventListener('click', () => showPage('lost'));
    document.getElementById('nav-found').addEventListener('click', () => showPage('found'));
    document.getElementById('nav-claimed').addEventListener('click', () => showPage('claimed'));

    document.getElementById('logout-button').addEventListener('click', () => {
        sessionStorage.clear();
        window.location.href = 'index.html';
    });
    
    // Modal Listeners
    document.querySelector('.close-button').addEventListener('click', closeEditModal);
    document.getElementById('edit-form').addEventListener('submit', handleEditFormSubmit);

    showPage('lost'); // Start on Lost Items
});

// --- (2) PAGE NAVIGATION ---
function showPage(pageId) {
    document.querySelectorAll('.page-content').forEach(page => page.classList.add('hidden'));
    document.getElementById(`page-${pageId}`).classList.remove('hidden');

    // Load data for the page
    if (pageId === 'lost') {
        fetchAdminItems('/api/items/lost', 'lost-items-list', 'lost');
    } else if (pageId === 'found') {
        fetchAdminItems('/api/items/found', 'found-items-list', 'found');
    } else if (pageId === 'claimed') {
        fetchAdminItems('/api/items/claimed', 'claimed-items-list', 'claimed');
    }
}

// --- (3) DATA FETCHING (Admin Version) ---
async function fetchAdminItems(url, listId, type) {
    try {
        const response = await fetch(url);
        const items = await response.json();
        
        const list = document.getElementById(listId);
        list.innerHTML = ''; 
        
        if (items.length === 0) {
            list.innerHTML = '<p>No items to display.</p>';
            return;
        }
        
        items.sort((a, b) => a.id - b.id); 
        
        items.forEach(item => {
            // Use the ADMIN version of the item card
            const card = createAdminItemCard(item, type);
            list.innerHTML += card;
        });
        
        // After cards are added, attach event listeners
        attachAdminListeners(listId);

    } catch (error) {
        console.error(`Error fetching ${type} items:`, error);
    }
}

// This function creates the card with Admin buttons
function createAdminItemCard(item, type) {
    // ** ADMINS CAN SEE THE CONTACT INFO **
    let contactInfo = `<p class="contact-info"><strong>Contact:</strong> ${item.reporterContact}</p>`;
    
    let adminButtons = `
        <button class="admin-btn edit-btn" data-id="${item.id}">Edit</button>
        <button class="admin-btn delete-btn" data-id="${item.id}">Delete</button>
    `;
    
    // Add "Mark as Claimed" button only if item is not already claimed
    if (type !== 'claimed') {
        adminButtons += `<button class="admin-btn claim-btn" data-id="${item.id}">Mark as Claimed</button>`;
    }

    return `
        <div class="item-card ${type}" data-item-id="${item.id}">
            <h3>${item.itemName} (ID: ${item.id})</h3>
            ${item.imagePath ? `<img src="/api/items/images/${item.imagePath}" alt="${item.itemName}" class="item-image">` : ''}
            <p><strong>Description:</strong> ${item.description}</p>
            <p><strong>Location:</strong> ${item.location}</p>
            <p><strong>Category:</strong> ${item.category}</p>
            <p><strong>Date Reported:</strong> ${item.dateReported}</p>
            <p><strong>Status:</strong> ${item.itemStatus}</p>
            ${contactInfo}
            <div class="admin-controls">
                ${adminButtons}
            </div>
        </div>
    `;
}

// --- (4) ATTACHING EVENT LISTENERS ---
// We must do this *after* the items are added to the page
function attachAdminListeners(listId) {
    const list = document.getElementById(listId);
    
    list.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => handleDelete(e.target.dataset.id));
    });
    
    list.querySelectorAll('.claim-btn').forEach(btn => {
        btn.addEventListener('click', (e) => handleClaim(e.target.dataset.id));
    });
    
    list.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => openEditModal(e.target.dataset.id));
    });
}

// --- (5) ADMIN ACTIONS ---

async function handleDelete(id) {
    if (!confirm(`Are you sure you want to delete item ID: ${id}?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/items/${id}`, { method: 'DELETE' });
        if (!response.ok) { throw new Error('Failed to delete.'); }
        
        alert('Item deleted successfully.');
        // Find the currently active page and refresh its content
        const activePage = document.querySelector('.page-content:not(.hidden)').id.split('-')[1];
        showPage(activePage); 
    } catch (err) {
        alert(`Error: ${err.message}`);
    }
}

async function handleClaim(id) {
    if (!confirm(`Are you sure you want to mark item ID: ${id} as CLAIMED?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/items/claim/${id}`, { method: 'PUT' });
        if (!response.ok) { throw new Error('Failed to claim item.'); }
        
        alert('Item marked as claimed.');
        // Refresh all lists by reloading the current page
        const activePage = document.querySelector('.page-content:not(.hidden)').id.split('-')[1];
        showPage(activePage);
    } catch (err) {
        alert(`Error: ${err.message}`);
    }
}

// --- (6) EDIT MODAL LOGIC ---

const modal = document.getElementById('edit-modal');

async function openEditModal(id) {
    try {
        // Fetch the item's current details
        const response = await fetch(`/api/items/${id}`);
        if (!response.ok) { throw new Error('Could not fetch item details.'); }
        
        const item = await response.json();
        
        // Pre-fill the form in the modal
        document.getElementById('edit-item-id').value = item.id;
        document.getElementById('edit-item-name').value = item.itemName;
        document.getElementById('edit-category').value = item.category;
        document.getElementById('edit-location').value = item.location;
        document.getElementById('edit-description').value = item.description;
        document.getElementById('edit-status').value = item.itemStatus;
        
        // Show the modal
        modal.classList.remove('hidden');
        
    } catch (err) {
        alert(`Error: ${err.message}`);
    }
}

function closeEditModal() {
    modal.classList.add('hidden');
}

async function handleEditFormSubmit(event) {
    event.preventDefault();
    
    const id = document.getElementById('edit-item-id').value;
    
    // Create the updated item object from the form
    const updatedItem = {
        itemName: document.getElementById('edit-item-name').value,
        category: document.getElementById('edit-category').value,
        location: document.getElementById('edit-location').value,
        description: document.getElementById('edit-description').value,
        itemStatus: document.getElementById('edit-status').value,
        id: id // Include the id for the update method
    };
    
    try {
        // Send the PUT request with the full object
        const response = await fetch(`/api/items/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedItem)
        });
        
        if (!response.ok) { throw new Error('Failed to save changes.'); }
        
        alert('Changes saved successfully.');
        closeEditModal();
        
        // Refresh the current page's list
        const activePage = document.querySelector('.page-content:not(.hidden)').id.split('-')[1];
        showPage(activePage);
        
    } catch (err) {
        alert(`Error: ${err.message}`);
    }
}