// إعدادات Firebase الخاصة بمشروعك cafe-orders
const firebaseConfig = {
  apiKey: "AIzaSyA-g7KKToXH72s0EnxkANztn2jv_hFw8P8",
  authDomain: "https://firebaseapp.com",
databaseURL: "https://cafe-orders-c9df0-default-rtdb.firebaseio.com",
  projectId: "cafe-orders-c9df0",
  storageBucket: "cafe-orders-c9df0.firebasestorage.app",
  messagingSenderId: "371270526890",
  appId: "1:371270526890:web:f987f3f2871b62c132edd3"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let cart = [];
let orderType = "استلام من الشباك";

function addToCart(name, price) {
  const existing = cart.find((item) => item.name === name);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name, price, qty: 1 });
  }
  updateCartUI();
}

function changeQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  updateCartUI();
  if (cart.length === 0) {
    closeCartModal();
  }
}

function updateCartUI() {
  const floatingCart = document.getElementById("floating-cart");
  const cartCount = document.getElementById("cart-count");
  const cartBarTotal = document.getElementById("cart-bar-total");
  const cartItemsDiv = document.getElementById("cart-items");
  const modalTotal = document.getElementById("modal-total");

  let totalQty = 0;
  let totalPrice = 0;
  cartItemsDiv.innerHTML = "";

  cart.forEach((item, index) => {
    totalQty += item.qty;
    totalPrice += item.price * item.qty;
     cartItemsDiv.innerHTML +=
      '<div class="cart-item" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">' +
        '<div>' +
          '<strong>' + item.name + '</strong>' +
          '<div style="font-size: 0.85rem; color: #7c583a;">' + (item.price * item.qty) + ' ريال</div>' +
        '</div>' +
        '<div class="qty-controls">' +
          '<button class="qty-btn" onclick="changeQty(' + index + ', -1)">-</button>' +
          '<span>' + item.qty + '</span>' +
          '<button class="qty-btn" onclick="changeQty(' + index + ', 1)">+</button>' +
        '</div>' +
      '</div>'; 
  });
  if (totalQty > 0) {
    floatingCart.classList.remove("hidden");
  } else {
    floatingCart.classList.add("hidden");
  }

  cartCount.textContent = totalQty;
  cartBarTotal.textContent = totalPrice + " ريال";
  modalTotal.textContent = totalPrice + " ريال";
}

function openCartModal() {
  document.getElementById("cart-modal").classList.remove("hidden");
}

function closeCartModal() {
  document.getElementById("cart-modal").classList.add("hidden");
}

function closeSuccessModal() {
  document.getElementById("success-modal").classList.add("hidden");
}

function setOrderType(type) {
  orderType = type;
  const btnPickup = document.getElementById("btn-pickup");
  const btnDelivery = document.getElementById("btn-delivery");
  const addressInput = document.getElementById("customer-address");

  if (type === "استلام من الشباك") {
    btnPickup.classList.add("active");
    btnDelivery.classList.remove("active");
    addressInput.classList.add("hidden");
  } else {
    btnDelivery.classList.add("active");
    btnPickup.classList.remove("active");
    addressInput.classList.remove("hidden");
  }
}

function submitOrderToFirebase() {
  if (cart.length === 0) {
    alert("السلة فارغة!");
    return;
  }

  const name = document.getElementById("customer-name").value.trim();
  const phone = document.getElementById("customer-phone").value.trim();
  const address = document.getElementById("customer-address").value.trim();
  const notes = document.getElementById("order-notes").value.trim();

  if (!name || !phone) {
    alert("فضلاً أدخل الاسم ورقم الجوال لإتمام الطلب.");
    return;
  }

  if (orderType === "توصيل للمنزل" && !address) {
    alert("فضلاً أدخل عنوان التوصيل.");
    return;
  }

  const submitBtn = document.getElementById("submit-order-btn");
  submitBtn.disabled = true;
  submitBtn.textContent = "جاري إرسال الطلب...";

  let total = 0;
  cart.forEach((item) => {
    total += item.price * item.qty;
  }); const counterRef = database.ref("orderCounter");
  counterRef.transaction((currentValue) => {
    return (currentValue || 0) + 1;
  }, (error, committed, snapshot) => {
    if (error || !committed) {
      alert("حدث خطأ في الاتصال، حاول مرة أخرى.");
      submitBtn.disabled = false;
      submitBtn.textContent = "تأكيد وإرسال الطلب";
      return;
    }

    const serialNumber = snapshot.val();
    const newOrderRef = database.ref("orders").push();

    newOrderRef.set({
      serial: serialNumber,
      customerName: name,
      customerPhone: phone,
      orderType: orderType,
      address: orderType === "توصيل للمنزل" ? address : "",
      notes: notes,
      items: cart,
      total: total,
      status: "جديد",
      time: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    }).then(() => {
      localStorage.setItem("lastOrderId", newOrderRef.key);
  trackOrderStatus(newOrderRef.key);
      cart = [];
      updateCartUI();
      closeCartModal();
      document.getElementById("order-notes").value = "";
      document.getElementById("order-serial-display").textContent = "#" + serialNumber;
      document.getElementById("success-modal").classList.remove("hidden");

      submitBtn.disabled = false;
      submitBtn.textContent = "تأكيد وإرسال الطلب";
    });
  });
}
// تفعيل تصفية المنتجات حسب التصنيف
function filterProducts(category, clickedButton) {
  // 1. إزالة التحديد عن جميع الأزرار وتفعيل الزر المضغوط
  const buttons = document.querySelectorAll('.cat-item');
  buttons.forEach(btn => btn.classList.remove('active'));
  clickedButton.classList.add('active');

  // 2. إظهار المنتجات المطابقة للتصنيف وإخفاء البقية
  const products = document.querySelectorAll('.product-card');
  products.foarEach(product => {
    const productCategory = product.getAttribute('data-category');
    
    if (category === 'all' || productCategory === category) {
    product.style.display = '';  
    } else {
      product.style.display = 'none';
    }
  });
}
// مراقبة حالة الطلب وتحديث الشريط للعميل
function trackOrderStatus(orderId) {
  const trackerBox = document.getElementById("orderTrackerBox");
  const statusText = document.getElementById("orderStatusText");

  database.ref("orders/" + orderId + "/status").on("value", (snapshot) => {
    const status = snapshot.val();
  if (status) {
      if (status.includes("مكتمل") || status.includes("جاهز") || status.includes("تم التسليم")) {
        trackerBox.style.display = "none";
        localStorage.removeItem("lastOrderId");
      } else {
        trackerBox.style.display = "block";
        statusText.innerText = status;
      }
    }
  });
}

// استرجاع حالة الطلب عند تحديث الصفحة
window.addEventListener("DOMContentLoaded", () => {
  const savedOrderId = localStorage.getItem("lastOrderId");
  if (savedOrderId) {
    trackOrderStatus(savedOrderId);
  }
});
