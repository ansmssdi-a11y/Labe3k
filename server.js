const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// البيانات التجريبية
const data = {
  governorates: [
    { id: 1, name: 'دمشق', arabicName: 'Damascus' },
    { id: 2, name: 'حلب', arabicName: 'Aleppo' },
    { id: 3, name: 'حمص', arabicName: 'Homs' },
    { id: 4, name: 'حماة', arabicName: 'Hama' }
  ],
  
  neighborhoods: {
    1: [
      { id: 1, name: 'الشام' },
      { id: 2, name: 'المالكي' },
      { id: 3, name: 'الميدان' },
      { id: 4, name: 'القصاع' }
    ],
    2: [
      { id: 5, name: 'السليمانية' },
      { id: 6, name: 'الجديدة' },
      { id: 7, name: 'زاهرة' },
      { id: 8, name: 'الفرقان' }
    ],
    3: [
      { id: 9, name: 'المركز' },
      { id: 10, name: 'الصوره' },
      { id: 11, name: 'الشرقية' },
      { id: 12, name: 'الغربية' }
    ],
    4: [
      { id: 13, name: 'السقيلبية' },
      { id: 14, name: 'الصنع' },
      { id: 15, name: 'الحاضر' },
      { id: 16, name: 'تلدو' }
    ]
  },
  
  services: [
    { id: 1, name: 'مطاعم', icon: '🍽️' },
    { id: 2, name: 'صيدليات', icon: '💊' },
    { id: 3, name: 'فنادق', icon: '🏨' },
    { id: 4, name: 'تأجير شقق', icon: '🏠' },
    { id: 5, name: 'تأجير سيارات', icon: '🚗' },
    { id: 6, name: 'بقاليات', icon: '🛒' }
  ],
  
  places: {
    1: {
      1: [
        { id: 1, name: 'مطعم ليالي الشام', type: 'مطاعم', owner: 'أحمد محمود', phone: '0962345678', rating: 4.5 },
        { id: 2, name: 'صيدلية الأمل', type: 'صيدليات', owner: 'علي حسن', phone: '0962111222', rating: 4.8 },
        { id: 3, name: 'فندق قصر الشام', type: 'فنادق', owner: 'محمد علي', phone: '0961122334', rating: 4.6 }
      ],
      2: [
        { id: 4, name: 'مطعم النور', type: 'مطاعم', owner: 'سارة محمد', phone: '0962999888', rating: 4.3 },
        { id: 5, name: 'بقالية المالكي', type: 'بقاليات', owner: 'خالد أحمد', phone: '0962555666', rating: 4.7 }
      ]
    }
  },
  
  paymentMethods: [
    { id: 1, name: 'PayPal', icon: '💳' },
    { id: 2, name: 'Mastercard', icon: '💳' },
    { id: 3, name: 'Visa Card', icon: '💳' },
    { id: 4, name: 'شام كاش', icon: '💰' },
    { id: 5, name: 'بنك إسلامي', icon: '🏦' },
    { id: 6, name: 'رصيد شرايح', icon: '📱' }
  ]
};

// المسارات (Routes)
app.get('/api/governorates', (req, res) => {
  res.json(data.governorates);
});

app.get('/api/neighborhoods/:govId', (req, res) => {
  const neighborhoods = data.neighborhoods[req.params.govId] || [];
  res.json(neighborhoods);
});

app.get('/api/services', (req, res) => {
  res.json(data.services);
});

app.get('/api/places/:govId/:neighId', (req, res) => {
  const places = data.places[req.params.govId]?.[req.params.neighId] || [];
  res.json(places);
});

app.get('/api/payment-methods', (req, res) => {
  res.json(data.paymentMethods);
});

// Socket.io للمحادثة المباشرة
io.on('connection', (socket) => {
  console.log('مستخدم جديد متصل:', socket.id);
  
  socket.on('join-chat', (data) => {
    socket.join(`place-${data.placeId}`);
    console.log(`المستخدم ${socket.id} انضم للمحادثة مع ${data.placeId}`);
  });
  
  socket.on('send-message', (message) => {
    io.to(`place-${message.placeId}`).emit('new-message', {
      sender: message.sender,
      text: message.text,
      timestamp: new Date().toLocaleTimeString('ar-SY')
    });
  });
  
  socket.on('disconnect', () => {
    console.log('المستخدم قطع الاتصال:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`التطبيق يعمل على http://localhost:${PORT}`);
});
