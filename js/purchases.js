// ==========================================
// PURCHASES & ONE-TIME DOWNLOAD SYSTEM
// ==========================================

function fetchUserPurchases() {
    const container = document.getElementById('purchases-container');
    if (!container) return;

    auth.onAuthStateChanged(user => {
        if (!user) return;

        // Fetch Orders
        db.ref('orders').orderByChild('userId').equalTo(user.uid).on('value', snapshot => {
            const orders = snapshot.val();
            if (!orders) {
                container.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--silver);">No purchases yet. <a href="products.html" style="color:var(--vivid-red)">Buy a pack!</a></p>';
                return;
            }

            // Convert to array and sort by latest first
            let orderArray = Object.keys(orders).map(key => ({id: key, ...orders[key]}));
            orderArray.sort((a,b) => b.createdAt - a.createdAt);

            let html = '';
            
            // We need product details, so fetch all products once
            db.ref('products').once('value').then(prodSnap => {
                const products = prodSnap.val() || {};
                
                orderArray.forEach(order => {
                    const p = products[order.productId];
                    if (!p) return;

                    let statusColor = 'var(--silver)';
                    let actionHtml = '';

                    if (order.status === 'pending') {
                        statusColor = '#ffbf00';
                        actionHtml = `<span style="color:${statusColor};font-weight:bold;text-transform:uppercase;">Pending Verification</span>`;
                    } else if (order.status === 'approved') {
                        statusColor = 'var(--neon-green)';
                        actionHtml = `<button class="btn-cyber" onclick="downloadPack('${order.id}', '${order.productId}')" style="width:100%;">DOWNLOAD PACK</button>`;
                    } else if (order.status === 'rejected') {
                        statusColor = 'var(--vivid-red)';
                        actionHtml = `<span style="color:${statusColor};font-weight:bold;text-transform:uppercase;">Rejected</span><p style="font-size:0.8rem;color:var(--silver);margin-top:5px;">Reason: ${order.rejectionReason || 'Invalid Proof'}</p>`;
                    }

                    html += `
                        <div class="product-card">
                            <div class="product-img-container">
                                ${p.image ? `<img src="${p.image}" alt="${p.name}">` : ''}
                            </div>
                            <div class="product-info">
                                <h3 class="product-name">${p.name}</h3>
                                <p class="product-price">₹${order.amount}</p>
                                <p style="font-size:0.8rem;color:var(--silver);margin-bottom:10px;">Order: ${order.orderId}</p>
                                <div style="margin-top:auto;border-top:1px solid rgba(255,255,255,0.1);padding-top:15px;">
                                    ${actionHtml}
                                </div>
                            </div>
                        </div>`;
                });
                container.innerHTML = html;
            });
        });
    });
}

// ==========================================
// TEMPORARY ONE-TIME DOWNLOAD SYSTEM
// ==========================================
async function downloadPack(orderId, productId) {
    showLoader();
    const userId = auth.currentUser.uid;

    // 1. Check if token is already used
    const tokenSnap = await db.ref(`downloadTokens/${userId}/${orderId}`).once('value');
    const tokenData = tokenSnap.val();

    if (tokenData && tokenData.isUsed) {
        hideLoader();
        showToast('Error: Download link already used.', true);
        return;
    }

    // 2. Fetch MediaFire Link from Product
    const prodSnap = await db.ref(`products/${productId}/mediafireLink`).once('value');
    const mediafireLink = prodSnap.val();

    if (!mediafireLink) {
        hideLoader();
        showToast('Error: File missing. Contact admin.', true);
        return;
    }

    // 3. Mark as used in Firebase
    if (tokenData) {
        await db.ref(`downloadTokens/${userId}/${orderId}`).update({ isUsed: true, usedAt: Date.now() });
    } else {
        await db.ref(`downloadTokens/${userId}/${orderId}`).set({
            isUsed: true,
            orderId: orderId,
            productId: productId,
            createdAt: Date.now()
        });
    }

    // 4. Redirect to MediaFire
    hideLoader();
    showToast('Redirecting to secure download...');
    setTimeout(() => {
        window.open(mediafireLink, '_blank');
    }, 1000);
}