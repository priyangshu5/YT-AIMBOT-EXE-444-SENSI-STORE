// ==========================================
// PAYMENT & IMAGEKIT UPLOAD SYSTEM (No Backend)
// ==========================================

let selectedFile = null;
let generatedOrderId = null;

async function initPaymentPage() {
    const purchaseData = JSON.parse(sessionStorage.getItem('current_purchase'));
    const summaryDiv = document.getElementById('order-summary');

    if (!purchaseData) {
        summaryDiv.innerHTML = '<p>No product selected. <a href="products.html" style="color:var(--vivid-red)">Browse Packs</a></p>';
        return;
    }

    // Fetch Product Details
    const productSnap = await db.ref('products/' + purchaseData.productId).once('value');
    const product = productSnap.val();

    if (!product) {
        summaryDiv.innerHTML = '<p>Product not found.</p>';
        return;
    }

    generatedOrderId = 'ORD-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    summaryDiv.innerHTML = `
        <h3>Order Summary</h3>
        <p style="margin:10px 0;font-size:1.2rem;">${product.name}</p>
        <p style="color:var(--silver);">Price: <span style="color:var(--neon-green);font-weight:bold;">₹${product.price}</span></p>
        <p style="color:var(--silver);font-size:0.9rem;margin-top:10px;">Order ID: <span style="color:var(--white);">${generatedOrderId}</span></p>
    `;

    // File Input Listener
    document.getElementById('proof-upload').addEventListener('change', (e) => {
        selectedFile = e.target.files[0];
        if (selectedFile) {
            document.getElementById('submit-proof').style.display = 'block';
        }
    });

    document.getElementById('submit-proof').addEventListener('click', uploadProof);
}

async function uploadProof() {
    if (!selectedFile) return showToast('Please select an image first.', true);
    
    showLoader();

    try {
        // 1. Generate ImageKit Authentication Signature in Browser
        const token = Math.random().toString(36).substring(2, 12); // Random token
        const expire = Math.floor(Date.now() / 1000) + 3600; // Expire in 1 hour
        const stringToSign = token + expire;
        const signature = CryptoJS.HmacSHA1(stringToSign, ImageKitConfig.privateKey).toString(CryptoJS.enc.Hex);

        // 2. Upload to ImageKit
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("fileName", generatedOrderId + ".jpg");
        formData.append("folder", "payment_proof/");
        formData.append("publicKey", ImageKitConfig.publicKey);
        
        // Attach the generated signature
        formData.append("signature", signature);
        formData.append("expire", expire);
        formData.append("token", token);

        const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
            method: "POST",
            body: formData
        });

        const uploadData = await uploadRes.json();

        if (uploadData.url) {
            // 3. Save to Firebase
            const purchaseData = JSON.parse(sessionStorage.getItem('current_purchase'));
            const userId = auth.currentUser.uid;
            
            // Create Order
            const orderRef = db.ref('orders').push();
            await orderRef.set({
                orderId: generatedOrderId,
                userId: userId,
                userEmail: auth.currentUser.email,
                productId: purchaseData.productId,
                amount: purchaseData.price,
                paymentProof: uploadData.url,
                status: 'pending',
                createdAt: Date.now()
            });

            // Create Notification for Admin
            await db.ref('notifications').push({
                type: 'new_order',
                message: `New payment proof uploaded for Order: ${generatedOrderId}`,
                orderId: orderRef.key,
                isRead: false,
                createdAt: Date.now()
            });

            hideLoader();
            showToast('Proof uploaded! Awaiting Admin verification.');
            setTimeout(() => window.location.href = 'purchases.html', 2000);
        } else {
            throw new Error(uploadData.message || 'ImageKit upload failed.');
        }
    } catch (error) {
        hideLoader();
        console.error("ImageKit Upload Error:", error);
        showToast('Upload failed: ' + error.message, true);
    }
}