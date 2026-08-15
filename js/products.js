// ==========================================
// PRODUCT SYSTEM (User Store)
// ==========================================

function fetchProducts() {
    const container = document.getElementById('product-container');
    if (!container) return;

    // Show Skeletons
    let skeletonHtml = '';
    for (let i = 0; i < 6; i++) {
        skeletonHtml += `
            <div class="product-card">
                <div class="product-img-container skeleton" style="height:180px;"></div>
                <div class="product-info">
                    <div class="skeleton" style="height:20px;width:80%;margin-bottom:15px;"></div>
                    <div class="skeleton" style="height:15px;width:50%;margin-bottom:15px;"></div>
                    <div class="skeleton" style="height:40px;width:100%;"></div>
                </div>
            </div>`;
    }
    container.innerHTML = skeletonHtml;

    db.ref('products').on('value', (snapshot) => {
        const products = snapshot.val();
        if (!products) {
            container.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--silver);">No products available yet.</p>';
            return;
        }

        let html = '';
        Object.keys(products).forEach(id => {
            const p = products[id];
            html += `
                <div class="product-card">
                    <div class="product-img-container">
                        ${p.image ? `<img src="${p.image}" alt="${p.name}">` : ''}
                    </div>
                    <div class="product-info">
                        <h3 class="product-name">${p.name}</h3>
                        <p class="product-price">₹${p.price}</p>
                        ${p.badge ? `<span style="color:var(--neon-green);font-size:0.8rem;text-transform:uppercase;display:block;margin-bottom:10px;">${p.badge}</span>` : ''}
                        <a href="product.html?id=${id}" class="btn-cyber" style="margin-top:auto;">View Details</a>
                    </div>
                </div>`;
        });
        container.innerHTML = html;
    });
}

function fetchProductDetails(id) {
    const container = document.getElementById('product-detail');
    
    db.ref('products/' + id).once('value').then(snapshot => {
        const p = snapshot.val();
        if (!p) {
            container.innerHTML = '<h2>Product not found.</h2>';
            return;
        }

        container.innerHTML = `
            <div class="detail-img glass metal-border">
                <img src="${p.image}" alt="${p.name}">
            </div>
            <div class="detail-info">
                <h1>${p.name}</h1>
                ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
                <p class="detail-price">₹${p.price}</p>
                
                <div class="meta-grid">
                    <p><strong>Category:</strong> ${p.category}</p>
                    <p><strong>Device:</strong> ${p.device}</p>
                </div>

                <div style="margin: 20px 0;">
                    <h3>Description</h3>
                    <p style="color:var(--silver);line-height:1.6;">${p.description}</p>
                </div>

                <div style="margin: 20px 0;">
                    <h3>Features</h3>
                    <p style="color:var(--silver);line-height:1.6;">${p.features}</p>
                </div>

                <button class="btn-cyber" onclick="proceedToPayment('${id}', ${p.price})" style="width:300px;">
                    BUY NOW
                </button>
            </div>
        `;
    });
}

function proceedToPayment(productId, price) {
    if (!auth.currentUser) {
        showToast('Please login to purchase.');
        setTimeout(() => window.location.href = 'login.html', 1500);
        return;
    }
    // Store in sessionStorage for payment page to pick up
    sessionStorage.setItem('current_purchase', JSON.stringify({ productId, price }));
    window.location.href = 'payment.html';
}