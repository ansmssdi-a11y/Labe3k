// متغيرات التطبيق
const app = {};
app.socket = io();
app.state = {
  selectedGovernorate: null,
  selectedNeighborhood: null,
  selectedService: null,
  selectedPlace: null,
  paymentMethod: null,
  orderData: {}
};

// دوال المساعدة
const api = {
  async getGovernorates() {
    const res = await fetch('/api/governorates');
    return res.json();
  },
  
  async getNeighborhoods(govId) {
    const res = await fetch(`/api/neighborhoods/${govId}`);
    return res.json();
  },
  
  async getServices() {
    const res = await fetch('/api/services');
    return res.json();
  },
  
  async getPlaces(govId, neighId) {
    const res = await fetch(`/api/places/${govId}/${neighId}`);
    return res.json();
  },
  
  async getPaymentMethods() {
    const res = await fetch('/api/payment-methods');
    return res.json();
  }
};

// إنشاء البطاقة
function createCard(item, onClick) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <h3>${item.icon ? item.icon + ' ' : ''}${item.name}</h3>
  `;
  card.addEventListener('click', () => onClick(item));
  return card;
}

// الخطوة 1: اختيار المحافظة
async function showGovernorates() {
  clearApp();
  const govs = await api.getGovernorates();
  
  const html = `
    <div class="step-container">
      <h2 class="step-title">🏛️ اختر المحافظة</h2>
      <div class="grid" id="govGrid"></div>
    </div>
  `;
  
  document.getElementById('app').innerHTML = html;
  const grid = document.getElementById('govGrid');
  
  govs.forEach(gov => {
    const card = createCard(gov, (item) => {
      app.state.selectedGovernorate = item.id;
      showNeighborhoods(item.id);
    });
    grid.appendChild(card);
  });
}

// الخطوة 2: اخت��ار الحي
async function showNeighborhoods(govId) {
  clearApp();
  const neighs = await api.getNeighborhoods(govId);
  const govs = await api.getGovernorates();
  const govName = govs.find(g => g.id === govId).name;
  
  const html = `
    <div class="step-container">
      <h2 class="step-title">🏘️ اختر الحي من ${govName}</h2>
      <div class="grid" id="neighGrid"></div>
      <button class="button-secondary" onclick="showGovernorates()">← رجوع</button>
    </div>
  `;
  
  document.getElementById('app').innerHTML = html;
  const grid = document.getElementById('neighGrid');
  
  neighs.forEach(neigh => {
    const card = createCard(neigh, (item) => {
      app.state.selectedNeighborhood = item.id;
      showServices(govId, item.id);
    });
    grid.appendChild(card);
  });
}

// الخطوة 3: اختيار نوع الخدمة
async function showServices(govId, neighId) {
  clearApp();
  const services = await api.getServices();
  
  const html = `
    <div class="step-container">
      <h2 class="step-title">🛍️ اختر نوع الخدمة</h2>
      <div class="grid" id="serviceGrid"></div>
      <button class="button-secondary" onclick="showNeighborhoods(${govId})">← رجوع</button>
    </div>
  `;
  
  document.getElementById('app').innerHTML = html;
  const grid = document.getElementById('serviceGrid');
  
  services.forEach(service => {
    const card = createCard(service, (item) => {
      app.state.selectedService = item.id;
      showPlaces(govId, neighId, item.id);
    });
    grid.appendChild(card);
  });
}

// الخطوة 4: اختيار المكان
async function showPlaces(govId, neighId, serviceId) {
  clearApp();
  const places = await api.getPlaces(govId, neighId);
  const filteredPlaces = places.filter(p => {
    const serviceTypes = ['مطاعم', 'صيدليات', 'فنادق', 'تأجير شقق', 'تأجير سيارات', 'بقاليات'];
    return p.type === serviceTypes[serviceId - 1];
  });
  
  const html = `
    <div class="step-container">
      <h2 class="step-title">📍 اختر المكان</h2>
      <div class="grid" id="placeGrid"></div>
      <button class="button-secondary" onclick="showServices(${govId}, ${neighId})">← رجوع</button>
    </div>
  `;
  
  document.getElementById('app').innerHTML = html;
  const grid = document.getElementById('placeGrid');
  
  if (filteredPlaces.length === 0) {
    grid.innerHTML = '<p style="text-align: center; color: #999;">لا توجد خدمات متاحة حالياً</p>';
    return;
  }
  
  filteredPlaces.forEach(place => {
    const card = createCard(place, (item) => {
      app.state.selectedPlace = item;
      showOrderForm(govId, neighId);
    });
    card.innerHTML += `<p style="font-size: 0.9em; margin-top: 10px;">⭐ ${place.rating}</p>`;
    grid.appendChild(card);
  });
}

// الخطوة 5: نموذج الطلب والمحادثة
async function showOrderForm(govId, neighId) {
  clearApp();
  const place = app.state.selectedPlace;
  
  const html = `
    <div class="step-container">
      <h2 class="step-title">📝 تفاصيل الطلب</h2>
      
      <div class="place-details">
        <h4>${place.name}</h4>
        <p><strong>المالك:</strong> ${place.owner}</p>
        <p><strong>الهاتف:</strong> <a href="tel:${place.phone}">${place.phone}</a></p>
        <p><strong>التقييم:</strong> ⭐ ${place.rating}</p>
      </div>
      
      <div class="input-group">
        <label>💬 محادثة مباشرة مع صاحب المكان</label>
        <div class="chat-container">
          <div class="chat-messages" id="chatMessages"></div>
          <div class="chat-input-group">
            <input type="text" id="messageInput" placeholder="اكتب رسالتك...">
            <button onclick="sendMessage()">إرسال</button>
          </div>
        </div>
      </div>
      
      <div class="input-group">
        <label>📦 تفاصيل الطلب</label>
        <textarea id="orderDetails" placeholder="اكتب تفاصيل طلبك..."></textarea>
      </div>
      
      <div class="input-group">
        <label>⏰ وقت التوصيل المفضل</label>
        <input type="time" id="deliveryTime">
      </div>
      
      <div class="input-group">
        <label>📱 رقم الهاتف</label>
        <input type="tel" id="phoneNumber" placeholder="09...">
      </div>
      
      <button onclick="sendConfirmationCode()">إرسال رمز التأكيد</button>
      
      <div id="confirmationStep" class="hidden" style="margin-top: 20px;">
        <div class="input-group">
          <label>✅ أدخل رمز التأكيد</label>
          <input type="text" id="confirmationCode" placeholder="أدخل الرمز هنا">
        </div>
        <button onclick="verifyCode()">التحقق</button>
      </div>
      
      <div id="paymentStep" class="hidden" style="margin-top: 20px;">
        <h3 style="color: #667eea; margin-bottom: 20px;">💳 اختر طريقة الدفع</h3>
        <div class="grid" id="paymentGrid"></div>
      </div>
      
      <button class="button-secondary" onclick="showPlaces(${govId}, ${neighId}, ${app.state.selectedService})" style="margin-top: 20px;">← رجوع</button>
    </div>
  `;
  
  document.getElementById('app').innerHTML = html;
  
  // الاتصال بـ Socket.io
  app.socket.emit('join-chat', { placeId: place.id });
}

// إرسال الرسالة
function sendMessage() {
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  
  if (!text) return;
  
  app.socket.emit('send-message', {
    placeId: app.state.selectedPlace.id,
    sender: 'user',
    text: text
  });
  
  input.value = '';
}

// استقبال الرسائل
app.socket.on('new-message', (message) => {
  const container = document.getElementById('chatMessages');
  if (!container) return;
  
  const msgEl = document.createElement('div');
  msgEl.className = `message ${message.sender}`;
  msgEl.innerHTML = `
    <p>${message.text}</p>
    <small>${message.timestamp}</small>
  `;
  container.appendChild(msgEl);
  container.scrollTop = container.scrollHeight;
});

// إرسال رمز التأكيد
function sendConfirmationCode() {
  const phone = document.getElementById('phoneNumber').value;
  
  if (!phone) {
    alert('الرجاء إدخال رقم الهاتف');
    return;
  }
  
  const code = Math.floor(100000 + Math.random() * 900000);
  alert(`تم إرسال رمز التأكيد: ${code}\n(في التطبيق الحقيقي سيتم إرساله عبر SMS)`);
  
  app.state.verificationCode = code;
  document.getElementById('confirmationStep').classList.remove('hidden');
}

// التحقق من الرمز
function verifyCode() {
  const input = document.getElementById('confirmationCode').value;
  
  if (input == app.state.verificationCode) {
    alert('✅ تم التحقق بنجاح!');
    showPaymentMethods();
  } else {
    alert('❌ رمز خاطئ');
  }
}

// عرض طرق الدفع
async function showPaymentMethods() {
  const methods = await api.getPaymentMethods();
  const grid = document.getElementById('paymentGrid');
  
  if (!grid) return;
  
  grid.innerHTML = '';
  methods.forEach(method => {
    const card = createCard(method, (item) => {
      app.state.paymentMethod = item.name;
      if (item.id === 1) {
        showPayPalPayment();
      } else if (item.id === 4) {
        showCODPayment();
      } else {
        completeOrder();
      }
    });
    grid.appendChild(card);
  });
}

// الدفع عند ��لاستلام
function showCODPayment() {
  const container = document.getElementById('paymentStep');
  container.innerHTML = `
    <div class="success-message">
      <h3>📞 سيتم الاتصال بك قريباً</h3>
      <p>سيتصل معك فريقنا للتأكيد على الطلب</p>
      <p style="margin-top: 10px; color: #d63031;"><strong>ملاحظة: السعر أغلى بـ 10% كخدمة توصيل</strong></p>
    </div>
    <button onclick="completeOrder()">تأكيد الطلب</button>
  `;
}

// PayPal
function showPayPalPayment() {
  const container = document.getElementById('paymentStep');
  container.innerHTML = `
    <div class="info-box">
      <p>سيتم تحويلك إلى PayPal للدفع الآمن</p>
    </div>
    <button onclick="alert('تم التحويل إلى PayPal'); completeOrder();">الذهاب إلى PayPal</button>
  `;
}

// إكمال الطلب
function completeOrder() {
  const details = document.getElementById('orderDetails')?.value || '';
  const time = document.getElementById('deliveryTime')?.value || '';
  const phone = document.getElementById('phoneNumber')?.value || '';
  
  clearApp();
  
  const html = `
    <div class="step-container">
      <div class="success-message" style="background: #d4edda; border: 2px solid #28a745; padding: 40px; text-align: center;">
        <h1 style="color: #28a745; font-size: 3em; margin-bottom: 20px;">✅</h1>
        <h2 style="color: #28a745; margin-bottom: 15px;">تم استقبال طلبك بنجاح!</h2>
        <p style="color: #155724; font-size: 1.1em; margin-bottom: 20px;">
          شكراً لاستخدامك تطبيق لبيك
        </p>
        
        <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; text-align: right; color: #333;">
          <h3 style="color: #667eea; margin-bottom: 15px;">📋 ملخص الطلب:</h3>
          <p><strong>الخدمة:</strong> ${app.state.selectedPlace.name}</p>
          <p><strong>المالك:</strong> ${app.state.selectedPlace.owner}</p>
          <p><strong>وقت التوصيل:</strong> ${time}</p>
          <p><strong>رقم الهاتف:</strong> ${phone}</p>
          <p><strong>طريقة الدفع:</strong> ${app.state.paymentMethod}</p>
          <p><strong>تفاصيل الطلب:</strong> ${details || '-'}</p>
        </div>
        
        <p style="color: #666; font-size: 0.95em; margin-bottom: 20px;">
          رقم الطلب: <strong>#${Math.floor(Math.random() * 1000000)}</strong>
        </p>
        
        <button onclick="showGovernorates()" style="background: #28a745; padding: 15px 30px; font-size: 1.1em;">🏠 العودة للرئيسية</button>
      </div>
    </div>
  `;
  
  document.getElementById('app').innerHTML = html;
}

// تنظيف الشاشة
function clearApp() {
  document.getElementById('app').innerHTML = '';
}

// بدء التطبيق
window.addEventListener('DOMContentLoaded', () => {
  const header = document.createElement('header');
  header.innerHTML = `
    <h1>🚀 لبيك</h1>
    <p>تطبيق توصيل الخدمات في سوريا</p>
  `;
  
  const container = document.createElement('div');
  container.className = 'container';
  container.innerHTML = '<div id="app"></div>';
  
  document.body.innerHTML = '';
  document.body.appendChild(header);
  document.body.appendChild(container);
  
  showGovernorates();
});
