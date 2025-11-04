document.getElementById('login-form').addEventListener('submit', async (event) => {
    event.preventDefault(); 
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const messageElement = document.getElementById('login-message');

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: username, password: password })
        });

        if (response.ok) {
            const user = await response.json();
            
            // Store user data in the browser's session
            sessionStorage.setItem('username', user.username);
            sessionStorage.setItem('userid', user.id);
            sessionStorage.setItem('userrole', user.role); // <-- CRITICAL CHANGE
            
            // *** NEW: Check the role and redirect ***
            if (user.role === 'admin') {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'dashboard.html';
            }

        } else {
            messageElement.textContent = 'Invalid username or password.';
            messageElement.style.color = 'red';
        }
    } catch (error) {
        console.error('Login error:', error);
        messageElement.textContent = 'An error occurred. Please try again.';
        messageElement.style.color = 'red';
    }
});