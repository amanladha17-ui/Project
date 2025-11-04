// --- (1) AUTHENTICATION & INITIALIZATION ---
const username = sessionStorage.getItem('username');
const userrole = sessionStorage.getItem('userrole');

// Security Check: If not logged in OR is an admin, kick them out
if (!username || userrole === 'admin') {
    sessionStorage.clear();
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('welcome-message').textContent = `Welcome, ${username}!`;
    
    document.getElementById('nav-report').addEventListener('click', () => showPage('report'));
    document.getElementById('nav-lost').addEventListener('click', () => showPage('lost'));
    document.getElementById('nav-found').addEventListener('click', () => showPage('found'));
    document.getElementById('nav-claimed').addEventListener('click', () => showPage('claimed'));
    
    document.getElementById('report-form').addEventListener('submit', handleFormSubmit);

    document.getElementById('logout-button').addEventListener('click', () => {
        sessionStorage.clear();
        window.location.href = 'index.html';
    });
    
    // Add listeners for all category filters
    document.querySelectorAll('.category-filter').forEach(filter => {
        filter.addEventListener('change', (event) => {
            const selectedCategory = event.target.value;
            const listId = event.target.dataset.listId;
            filterItemsByCategory(listId, selectedCategory);
        });
    });

    showPage('report'); // Start on the report page
});

// --- (2) PAGE NAVIGATION ---
function showPage(pageId) {
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.add('hidden');
    });
    document.getElementById(`page-${pageId}`).classList.remove('hidden');

    if (pageId === 'lost') {
        fetchItems('/api/items/lost', 'lost-items-list', 'lost');
    } else if (pageId === 'found') {
        fetchItems('/api/items/found', 'found-items-list', 'found');
    } else if (pageId === 'claimed') {
        fetchItems('/api/items/claimed', 'claimed-items-list', 'claimed');
    }
}

// --- (3) DATA FETCHING & FILTERING ---
async function fetchItems(url, listId, type) {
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
            const card = createItemCard(item, type);
            list.innerHTML += card;
        });
        
        // Reset filter to "All"
        const filterId = listId.replace('-items-list', '-category-filter');
        document.getElementById(filterId).value = 'All';

    } catch (error) {
        console.error(`Error fetching ${type} items:`, error);
    }
}

// *** NEW: JavaScript-side filtering ***
function filterItemsByCategory(listId, category) {
    const list = document.getElementById(listId);
    const items = list.querySelectorAll('.item-card');
    
    items.forEach(item => {
        const itemCategory = item.dataset.category;
        if (category === 'All' || itemCategory === category) {
            item.style.display = 'block'; // Show the item
        } else {
            item.style.display = 'none'; // Hide the item
        }
    });
}

function createItemCard(item, type) {
    // Note: We are storing the category in "data-category" for filtering
    // ** We are NOT displaying item.reporterContact **
    return `
        <div class="item-card ${type}" data-item-id="${item.id}" data-category="${item.category}">
            <h3>${item.itemName}</h3>
            ${item.imagePath ? `<img src="/api/items/images/${item.imagePath}" alt="${item.itemName}" class="item-image">` : ''}
            <p><strong>Description:</strong> ${item.description}</p>
            <p><strong>Location:</strong> ${item.location}</p>
            <p><strong>Category:</strong> ${item.category}</p>
            <p><strong>Date Reported:</strong> ${item.dateReported}</p>
            <p><strong>Status:</strong> ${item.itemStatus}</p>
        </div>
    `;
}

// --- (4) FORM SUBMISSION ---
async function handleFormSubmit(event) {
    event.preventDefault(); 

    const itemType = document.getElementById('item-type').value;
    const itemImageFile = document.getElementById('item-image').files[0];
    const loggedInUserId = sessionStorage.getItem('userid'); 

    const itemData = {
        itemName: document.getElementById('item-name').value,
        category: document.getElementById('category').value,
        location: document.getElementById('location').value,
        description: document.getElementById('description').value,
        reporterContact: document.getElementById('contact').value,
        itemType: itemType,
        itemStatus: itemType === 'LOST' ? 'Lost' : 'Found',
        reportedbyuserid: loggedInUserId
    };

    try {
        const textResponse = await fetch('/api/items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData)
        });

        if (!textResponse.ok) { throw new Error('Failed to submit item text.'); }
        const newItem = await textResponse.json();
        const newItemId = newItem.id;

        if (itemImageFile) {
            const formData = new FormData();
            formData.append('file', itemImageFile);
            const imageResponse = await fetch(`/api/items/upload/${newItemId}`, {
                method: 'POST',
                body: formData
            });
            if (!imageResponse.ok) { throw new Error('Item text was saved, but image upload failed.'); }
        }

        alert('Item reported successfully!');
        document.getElementById('report-form').reset();
        
        if (itemType === 'LOST') { showPage('lost'); } 
        else { showPage('found'); }

    } catch (error) {
        console.error('Error submitting form:', error);
        alert(`Error: ${error.message}`);
    }
}