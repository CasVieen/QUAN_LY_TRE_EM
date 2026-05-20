/* ==========================================================================
   KidSafe Link - Application Logic (Vanilla JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // 1. Initialize Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // ==========================================================================
  // App State Management (Mock Database)
  // ==========================================================================
  const state = {
    screenTimeToday: 75, // in minutes (1h 15m)
    screenTimeLimit: 120, // in minutes (2h)
    isEmergencyLocked: false,
    studyMode: true,
    sleepMode: false,
    webFilter: true,
    blockAdult: true,
    blockGambling: true,
    blacklistUrls: ['gamevui.com', 'phimmoi.net'],
    
    appControls: {
      tiktok: 'block',
      youtube: 'allow',
      roblox: 'block',
      messenger: 'allow',
      duolingo: 'allow',
      calculator: 'allow',
      audiobook: 'allow'
    },
    
    pendingRequests: [
      {
        id: 1,
        type: 'time',
        duration: 15,
        reason: 'Con vừa làm xong bài tập Tiếng Việt, ba mẹ cho con chơi một tí nhé!',
        time: '2 phút trước'
      }
    ],

    agreements: [
      {
        id: 1,
        rule: 'Không chạm vào điện thoại trước khi đi ngủ ít nhất 30 phút.',
        reward: 'Được đọc truyện cổ tích cùng mẹ trước khi ngủ.',
        checked: true
      },
      {
        id: 2,
        rule: 'Giúp bố mẹ làm việc nhà (quét nhà, lau bàn).',
        reward: 'Tặng thêm 15 phút xem hoạt hình ngày hôm sau.',
        checked: true
      }
    ],

    // Location coordinates (Hanoi area for testing)
    locations: {
      school: [21.0285, 105.8542],
      home: [21.0315, 105.8495],
      outside: [21.0245, 105.8612]
    },
    childCurrentLoc: 'school', // 'school', 'home', 'outside'
    childCoords: [21.0285, 105.8542] // defaults to school
  };

  // ==========================================================================
  // Elements Selection
  // ==========================================================================
  
  // Tabs & Navigation
  const menuItems = document.querySelectorAll('.menu-item');
  const tabContents = document.querySelectorAll('.tab-content');
  const pageTitle = document.getElementById('page-title');
  const pageSubtitle = document.getElementById('page-subtitle');
  
  // Quick Controls
  const btnQuickLock = document.getElementById('btn-quick-lock');
  const toggleStudyMode = document.getElementById('toggle-study-mode');
  const toggleSleepMode = document.getElementById('toggle-sleep-mode');
  const toggleWebFilter = document.getElementById('toggle-web-filter');
  
  // Screen Time Tab
  const inputTotalLimit = document.getElementById('input-total-limit');
  const lblTotalLimit = document.getElementById('lbl-total-limit');
  const limitSelects = document.querySelectorAll('.limit-select');
  
  // App & Web Filter Tab
  const appToggleButtons = document.querySelectorAll('.app-toggle-btn');
  const inputBlacklistUrl = document.getElementById('input-blacklist-url');
  const btnAddBlacklist = document.getElementById('btn-add-blacklist');
  const blacklistTagsContainer = document.getElementById('blacklist-tags-container');
  const checkBlockAdult = document.getElementById('block-adult-sites');
  const checkBlockGambling = document.getElementById('block-gambling-sites');
  
  // Map Tab
  const btnGeofenceIn = document.getElementById('btn-trigger-geofence-in');
  const btnGeofenceOut = document.getElementById('btn-trigger-geofence-out');
  const lblMapCurrentLoc = document.getElementById('map-current-loc');
  const lblMapLastUpdated = document.getElementById('map-last-updated');
  
  // Dashboard Items
  const dashScreenTime = document.getElementById('dash-screen-time');
  const dashStatusEmoji = document.getElementById('dash-status-emoji');
  const dashStatusText = document.getElementById('dash-status-text');
  const dashStatusSub = document.getElementById('dash-status-sub');
  const dashLocationText = document.getElementById('dash-location-text');
  const pendingRequestsList = document.getElementById('pending-requests-list');
  const requestsCountBadge = document.getElementById('requests-count');
  const alertsContainer = document.getElementById('alerts-container');
  
  // Agreements Tab
  const agreeRuleInput = document.getElementById('agree-rule-input');
  const agreeRewardInput = document.getElementById('agree-reward-input');
  const agreeFrequency = document.getElementById('agree-frequency');
  const btnCreateAgreement = document.getElementById('btn-create-agreement');
  const contractItemsContainer = document.getElementById('contract-items-container');
  
  // Child Simulator Elements
  const phoneClock = document.getElementById('phone-clock');
  const phoneTimeLeft = document.getElementById('phone-time-left');
  const childPhoneScreen = document.getElementById('child-phone-screen');
  const phoneAppArea = document.getElementById('phone-app-area');
  const phoneViewHome = document.getElementById('phone-view-home');
  const phoneViewLocked = document.getElementById('phone-view-locked');
  const phoneViewStudyMode = document.getElementById('phone-view-studymode');
  const phoneHomeBtn = document.getElementById('phone-home-btn');
  const btnChildAskTime = document.getElementById('btn-child-ask-time');
  const btnChildAskTimeLock = document.getElementById('btn-child-ask-time-lock');
  const btnGoBackStudy = document.getElementById('btn-go-back-study');
  const lockScreenMessage = document.getElementById('lock-screen-message');
  
  // Modals
  const askTimeModal = document.getElementById('ask-time-modal');
  const btnCloseAskModal = document.getElementById('btn-close-ask-modal');
  const btnSubmitTimeRequest = document.getElementById('btn-submit-time-request');
  const selectAskDuration = document.getElementById('select-ask-duration');
  const txtAskReason = document.getElementById('txt-ask-reason');

  // ==========================================================================
  // Core App Navigation
  // ==========================================================================
  menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      
      const tabId = item.getAttribute('data-tab');
      
      // Update sidebar active state
      menuItems.forEach(mi => mi.classList.remove('active'));
      item.classList.add('active');
      
      // Switch active tab view
      tabContents.forEach(tab => {
        tab.classList.remove('active');
        if (tab.id === `tab-${tabId}`) {
          tab.classList.add('active');
        }
      });
      
      // Update Page Headers
      updateHeaderTitles(tabId);
      
      // Special tab triggers
      if (tabId === 'location') {
        setTimeout(invalidateMapSize, 100);
      }
    });
  });

  function updateHeaderTitles(tabId) {
    const titles = {
      'dashboard': { title: 'Tổng quan hệ thống', sub: 'Giám sát trạng thái của con trong thời gian thực' },
      'time-mgmt': { title: 'Quản lý thời gian sử dụng', sub: 'Đặt giới hạn hàng ngày và lên lịch biểu khoá/mở thiết bị' },
      'app-filter': { title: 'Bộ lọc nội dung & Ứng dụng', sub: 'Chặn hoặc cho phép các ứng dụng và lọc website độc hại' },
      'location': { title: 'Theo dõi định vị', sub: 'Bản đồ trực tuyến hiển thị vị trí của con và vùng an toàn' },
      'reports': { title: 'Báo cáo sử dụng thiết bị', sub: 'Xem số liệu phân tích thời gian dùng máy của con' },
      'agreements': { title: 'Thỏa thuận gia đình', sub: 'Cùng bé tạo dựng thói quen tốt qua các cam kết tự nguyện' }
    };
    
    if (titles[tabId]) {
      pageTitle.innerText = titles[tabId].title;
      pageSubtitle.innerText = titles[tabId].sub;
    }
  }

  // ==========================================================================
  // Toast Notification System
  // ==========================================================================
  function showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const emojis = {
      'info': 'ℹ️',
      'success': '🎉',
      'warning': '⚠️',
      'danger': '🚫'
    };
    
    toast.innerHTML = `
      <span class="toast-emoji">${emojis[type] || '🔔'}</span>
      <div class="toast-message">
        <h5>${title}</h5>
        <p>${message}</p>
      </div>
      <button class="toast-close">&times;</button>
    `;
    
    container.appendChild(toast);
    
    // Bind close event
    toast.querySelector('.toast-close').addEventListener('click', () => {
      toast.remove();
    });
    
    // Auto remove
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'toastSlideIn 0.3s cubic-bezier(0.18, 0.89, 0.32, 1.28) reverse forwards';
        setTimeout(() => toast.remove(), 300);
      }
    }, 4000);
  }

  // ==========================================================================
  // Parent controls implementation
  // ==========================================================================

  // Quick emergency lock button
  btnQuickLock.addEventListener('click', () => {
    state.isEmergencyLocked = !state.isEmergencyLocked;
    
    if (state.isEmergencyLocked) {
      btnQuickLock.innerHTML = '<i data-lucide="unlock"></i> Mở khóa thiết bị';
      btnQuickLock.className = 'btn btn-success';
      showToast('Đã khóa khẩn cấp', 'Điện thoại của con đã được khóa ngay lập tức.', 'danger');
      addAlert('Khóa khẩn cấp', 'Phụ huynh đã kích hoạt khóa thiết bị khẩn cấp', 'danger');
    } else {
      btnQuickLock.innerHTML = '<i data-lucide="lock"></i> Khóa khẩn cấp';
      btnQuickLock.className = 'btn btn-warning';
      showToast('Đã mở khóa thiết bị', 'Điện thoại của con đã có thể sử dụng lại bình thường.', 'success');
      addAlert('Mở khóa', 'Thiết bị đã được mở khóa bởi phụ huynh', 'info');
    }
    
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
    
    syncChildSimulator();
  });

  // Toggle study mode
  toggleStudyMode.addEventListener('change', (e) => {
    state.studyMode = e.target.checked;
    if (state.studyMode) {
      showToast('Bật Chế độ học tập', 'Mạng xã hội và Games trên máy con đã bị khóa.', 'success');
      addAlert('Chế độ học tập', 'Kích hoạt chế độ học tập tự động', 'info');
    } else {
      showToast('Tắt Chế độ học tập', 'Các ứng dụng giải trí đã được mở khóa.', 'info');
    }
    syncChildSimulator();
    updateDashboardUI();
  });

  // Toggle sleep mode
  toggleSleepMode.addEventListener('change', (e) => {
    state.sleepMode = e.target.checked;
    if (state.sleepMode) {
      showToast('Bật Chế độ ngủ', 'Điện thoại của con tạm khóa để đi ngủ.', 'warning');
      addAlert('Chế độ ngủ', 'Điện thoại con đã khóa do đến giờ đi ngủ', 'warning');
    } else {
      showToast('Tắt Chế độ ngủ', 'Điện thoại của con đã được mở khóa.', 'info');
    }
    syncChildSimulator();
    updateDashboardUI();
  });

  // Toggle web filter
  toggleWebFilter.addEventListener('change', (e) => {
    state.webFilter = e.target.checked;
    checkBlockAdult.checked = state.webFilter;
    checkBlockGambling.checked = state.webFilter;
    showToast(
      state.webFilter ? 'Bật bộ lọc web' : 'Tắt bộ lọc web',
      state.webFilter ? 'Các website không lành mạnh đã bị lọc bỏ.' : 'Lưu ý: Bé có thể truy cập mọi trang web lúc này.',
      state.webFilter ? 'success' : 'warning'
    );
  });

  // Daily Screen Limit slider
  inputTotalLimit.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    lblTotalLimit.innerText = val === 0 ? 'Khóa' : val;
    state.screenTimeLimit = val * 60; // convert to minutes
    
    // Update left screen time labels
    updateScreenTimeLabels();
    syncChildSimulator();
  });

  // App-specific limit selection
  limitSelects.forEach(select => {
    select.addEventListener('change', (e) => {
      const app = e.target.getAttribute('data-app');
      const val = e.target.value;
      
      if (val === 'block') {
        state.appControls[app] = 'block';
        showToast('Đã chặn ứng dụng', `Ứng dụng ${app.toUpperCase()} đã bị chặn hoàn toàn.`, 'danger');
      } else {
        state.appControls[app] = 'allow';
        showToast('Đặt giới hạn ứng dụng', `Đã cập nhật giới hạn thời gian cho ${app.toUpperCase()}.`, 'success');
      }
      syncChildSimulator();
    });
  });

  // App Allowed / Blocked Buttons in App control Tab
  appToggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const app = btn.getAttribute('data-app');
      const status = btn.getAttribute('data-status');
      
      // Update active class in button group
      const parentGroup = btn.parentElement;
      parentGroup.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      state.appControls[app] = status;
      showToast(
        status === 'allow' ? 'Đã cho phép app' : 'Đã chặn app',
        `Ứng dụng ${app.toUpperCase()} đã được ${status === 'allow' ? 'Mở khóa' : 'Khóa lại'}.`,
        status === 'allow' ? 'success' : 'danger'
      );
      
      syncChildSimulator();
    });
  });

  // URL Blacklist Management
  btnAddBlacklist.addEventListener('click', () => {
    const url = inputBlacklistUrl.value.trim().toLowerCase();
    if (!url) return;
    
    // Simple validation
    if (!url.includes('.') || url.length < 4) {
      showToast('Đầu vào không hợp lệ', 'Vui lòng nhập tên miền hợp lệ (ví dụ: game.com)', 'warning');
      return;
    }
    
    if (state.blacklistUrls.includes(url)) {
      showToast('Đã tồn tại', 'Địa chỉ web này đã có sẵn trong danh sách chặn.', 'warning');
      return;
    }
    
    state.blacklistUrls.push(url);
    inputBlacklistUrl.value = '';
    renderBlacklistTags();
    showToast('Đã thêm chặn web', `Website ${url} đã được thêm vào danh sách cấm.`, 'success');
  });

  function renderBlacklistTags() {
    blacklistTagsContainer.innerHTML = '';
    state.blacklistUrls.forEach(url => {
      const tag = document.createElement('span');
      tag.className = 'blacklist-tag';
      tag.innerHTML = `${url} <button class="btn-remove-tag" data-url="${url}">×</button>`;
      
      // Bind delete click
      tag.querySelector('.btn-remove-tag').addEventListener('click', () => {
        state.blacklistUrls = state.blacklistUrls.filter(u => u !== url);
        renderBlacklistTags();
        showToast('Đã gỡ chặn web', `Bé đã có thể truy cập ${url} bình thường.`, 'info');
      });
      
      blacklistTagsContainer.appendChild(tag);
    });
  }

  // Render initial blacklists
  renderBlacklistTags();

  // Web Filter Toggles inside App control tab
  checkBlockAdult.addEventListener('change', (e) => {
    state.blockAdult = e.target.checked;
    showToast(
      state.blockAdult ? 'Bật lọc web đen' : 'Tắt lọc web đen',
      state.blockAdult ? 'Chặn nội dung người lớn & bạo lực.' : 'Đã tắt bộ lọc web đen.',
      state.blockAdult ? 'success' : 'warning'
    );
  });
  
  checkBlockGambling.addEventListener('change', (e) => {
    state.blockGambling = e.target.checked;
    showToast(
      state.blockGambling ? 'Bật lọc game/cờ bạc' : 'Tắt lọc game/cờ bạc',
      state.blockGambling ? 'Chặn các trang cờ bạc và cá cược.' : 'Đã tắt bộ lọc game.',
      state.blockGambling ? 'success' : 'warning'
    );
  });

  // ==========================================================================
  // Agreements Creation
  // ==========================================================================
  btnCreateAgreement.addEventListener('click', () => {
    const rule = agreeRuleInput.value.trim();
    const reward = agreeRewardInput.value.trim();
    
    if (!rule || !reward) {
      showToast('Thiếu thông tin', 'Vui lòng điền đầy đủ Quy tắc và Phần thưởng thỏa thuận.', 'warning');
      return;
    }
    
    const newAgreement = {
      id: state.agreements.length + 1,
      rule: rule,
      reward: reward,
      checked: true
    };
    
    state.agreements.push(newAgreement);
    
    // Reset form
    agreeRuleInput.value = '';
    agreeRewardInput.value = '';
    
    renderAgreementsContract();
    showToast('Tạo thỏa thuận thành công', 'Thỏa thuận mới đã được ký kết và lưu trữ trên máy con.', 'success');
  });

  function renderAgreementsContract() {
    contractItemsContainer.innerHTML = '';
    state.agreements.forEach(ag => {
      const row = document.createElement('div');
      row.className = 'contract-item-row';
      row.innerHTML = `
        <div class="contract-item-check">✅</div>
        <div class="contract-item-text">
          <strong>Quy tắc:</strong> ${ag.rule}
          <br>
          <strong>Phần thưởng:</strong> ${ag.reward}
        </div>
      `;
      contractItemsContainer.appendChild(row);
    });
  }

  // Initial render agreements
  renderAgreementsContract();

  // ==========================================================================
  // Alerts helper
  // ==========================================================================
  function addAlert(title, text, type = 'info') {
    const item = document.createElement('div');
    item.className = `alert-item alert-${type}`;
    
    const emojis = {
      'danger': '🚫',
      'warning': '⏰',
      'info': '📍'
    };
    
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    item.innerHTML = `
      <span class="alert-icon">${emojis[type] || '🔔'}</span>
      <div class="alert-text">
        <p><strong>${title}</strong>: ${text}</p>
        <span class="alert-time">Hôm nay, ${time}</span>
      </div>
    `;
    
    alertsContainer.insertBefore(item, alertsContainer.firstChild);
  }

  // ==========================================================================
  // Leaflet Map Setup
  // ==========================================================================
  let map, childMarker, schoolCircle, homeCircle;

  function initMap() {
    // Check if Leaflet library is loaded (helps prevent crash when offline)
    if (typeof L === 'undefined') {
      console.warn('Leaflet.js is not loaded. Map will not be displayed.');
      const mapDiv = document.getElementById('map');
      if (mapDiv) {
        mapDiv.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; background: #F1F5F9; color: var(--text-muted); padding: 20px; text-align: center; font-weight: 700;">
            <span>📍 Bản đồ Ngoại tuyến (Offline)</span>
            <p style="font-size: 0.8rem; font-weight: 600; margin-top: 6px; color: var(--text-light);">Vui lòng kết nối Internet để hiển thị bản đồ trực tuyến thực tế.</p>
          </div>
        `;
      }
      return;
    }

    // Coordinate definitions [Latitude, Longitude]
    const schoolCoords = state.locations.school;
    const homeCoords = state.locations.home;
    const initialCoords = state.childCoords;
    
    // Set up Leaflet Map inside #map
    map = L.map('map', {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView(initialCoords, 15);
    
    // Add tile layer (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    // Custom Child Emoji Marker Icon
    const childIcon = L.divIcon({
      html: '<div style="font-size: 26px; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.15));">👦</div>',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      className: 'child-marker-leaflet'
    });

    const homeIcon = L.divIcon({
      html: '<div style="font-size: 24px;">🏠</div>',
      iconSize: [30, 30],
      className: 'custom-icon-leaflet'
    });

    const schoolIcon = L.divIcon({
      html: '<div style="font-size: 24px;">🏫</div>',
      iconSize: [30, 30],
      className: 'custom-icon-leaflet'
    });
    
    // Add markers
    childMarker = L.marker(initialCoords, { icon: childIcon }).addTo(map)
      .bindPopup('<b>Gia Bảo</b><br>Đang ở đây!').openPopup();
      
    L.marker(homeCoords, { icon: homeIcon }).addTo(map)
      .bindPopup('<b>Nhà riêng</b><br>Vùng an toàn');
      
    L.marker(schoolCoords, { icon: schoolIcon }).addTo(map)
      .bindPopup('<b>Trường học</b><br>Vùng an toàn');
      
    // Add Safe Zone Circles
    schoolCircle = L.circle(schoolCoords, {
      color: '#10B981',
      fillColor: '#D1FAE5',
      fillOpacity: 0.25,
      radius: 200
    }).addTo(map);
    
    homeCircle = L.circle(homeCoords, {
      color: '#3B82F6',
      fillColor: '#DBEAFE',
      fillOpacity: 0.25,
      radius: 150
    }).addTo(map);
  }

  function invalidateMapSize() {
    if (map) {
      map.invalidateSize();
    }
  }

  // Initialize Map safely
  try {
    initMap();
  } catch (err) {
    console.error('Error loading Leaflet Map: ', err);
  }

  // Map simulation buttons
  btnGeofenceIn.addEventListener('click', () => {
    simulateChildMovement('home');
  });

  btnGeofenceOut.addEventListener('click', () => {
    simulateChildMovement('outside');
  });

  function simulateChildMovement(destination) {
    let destCoords;
    let locationName;
    let geofenceStatusMsg;
    
    if (destination === 'home') {
      destCoords = state.locations.home;
      locationName = 'Nhà riêng';
      state.childCurrentLoc = 'home';
      geofenceStatusMsg = 'Gia Bảo đã về đến vùng an toàn: <strong>Nhà riêng</strong>';
      showToast('Cảnh báo Vị trí', 'Con đã về đến Nhà riêng.', 'success');
      addAlert('Định vị', 'Con đã đến Nhà riêng', 'info');
    } else if (destination === 'outside') {
      destCoords = state.locations.outside;
      locationName = 'Khu phố (Ngoài vùng an toàn)';
      state.childCurrentLoc = 'outside';
      geofenceStatusMsg = 'Phát hiện con rời khỏi vùng an toàn!';
      showToast('Cảnh báo Nguy hiểm', 'Bé Gia Bảo vừa đi ra ngoài vùng an toàn.', 'danger');
      addAlert('Rời vùng an toàn', 'Bé đã di chuyển ra ngoài khu vực trường học/nhà', 'danger');
    }
    
    state.childCoords = destCoords;
    
    // Move marker with animation on map
    if (childMarker && map) {
      childMarker.setLatLng(destCoords);
      map.panTo(destCoords);
      childMarker.bindPopup(`<b>Gia Bảo</b><br>Đang ở: ${locationName}`).openPopup();
    }
    
    // Update labels
    lblMapCurrentLoc.innerText = locationName;
    lblMapLastUpdated.innerText = 'Cập nhật: Vừa xong';
    dashLocationText.innerText = destination === 'home' ? 'Nhà riêng' : 'Ngoại vi';
    
    const locationStatusBadge = document.querySelector('.geofence-item:first-child .geofence-status');
    const schoolStatusBadge = document.querySelector('.geofence-item:last-child .geofence-status');
    
    if (destination === 'home') {
      locationStatusBadge.className = 'geofence-status in-zone success-status';
      locationStatusBadge.innerText = 'Đang ở đây';
      
      schoolStatusBadge.className = 'geofence-status in-zone';
      schoolStatusBadge.innerText = 'Đã rời đi';
      
      // Update top header status too
      document.querySelector('.stat-card:nth-child(3) .stat-sub').className = 'stat-sub text-success';
      document.querySelector('.stat-card:nth-child(3) .stat-sub').innerText = 'Trong vùng an toàn';
    } else {
      locationStatusBadge.className = 'geofence-status in-zone';
      locationStatusBadge.innerText = 'Đã rời đi';
      
      schoolStatusBadge.className = 'geofence-status in-zone';
      schoolStatusBadge.innerText = 'Đã rời đi';
      
      document.querySelector('.stat-card:nth-child(3) .stat-sub').className = 'stat-sub text-danger';
      document.querySelector('.stat-card:nth-child(3) .stat-sub').innerText = 'Ngoài vùng an toàn! ⚠️';
    }
    
    updateDashboardUI();
  }

  // ==========================================================================
  // Chart.js Configuration (Reports Tab)
  // ==========================================================================
  let weeklyChart, categoryChart;

  function initCharts() {
    const weeklyCanvas = document.getElementById('weeklyTimeChart');
    const categoryCanvas = document.getElementById('categoryDistributionChart');
    
    if (!weeklyCanvas || !categoryCanvas) return;
    
    // Weekly Bar Chart
    weeklyChart = new Chart(weeklyCanvas, {
      type: 'bar',
      data: {
        labels: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'],
        datasets: [{
          label: 'Thời gian dùng máy (phút)',
          data: [90, 105, 75, 120, 60, 180, 150],
          backgroundColor: '#3B82F6',
          borderRadius: 8,
          borderSkipped: false,
          hoverBackgroundColor: '#2563EB'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) { return value + ' phút'; }
            },
            grid: {
              color: '#F1F5F9'
            }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });

    // Category Doughnut Chart
    categoryChart = new Chart(categoryCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Học tập', 'Giải trí', 'Mạng xã hội', 'Khác'],
        datasets: [{
          data: [35, 45, 15, 5],
          backgroundColor: [
            '#10B981', // Mint Green
            '#FF0000', // YouTube Red
            '#8B5CF6', // Violet
            '#94A3B8'  // Slate grey
          ],
          borderWidth: 2,
          borderColor: '#FFFFFF'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        cutout: '70%'
      }
    });
  }

  // Initialize charts safely
  try {
    if (typeof Chart !== 'undefined') {
      initCharts();
    } else {
      console.warn('Chart.js is not loaded. Charts will not be displayed.');
      const reportsTab = document.getElementById('tab-reports');
      if (reportsTab) {
        reportsTab.innerHTML = `
          <div class="card playful-card" style="grid-column: span 2; padding: 40px; text-align: center;">
            <h3>📊 Báo cáo Sử dụng (Chế độ Ngoại tuyến)</h3>
            <p style="color: var(--text-muted); margin-top: 10px;">
              Vui lòng kết nối Internet để tải thư viện Chart.js và xem biểu đồ phân tích trực quan.
            </p>
          </div>
        `;
      }
    }
  } catch (err) {
    console.error('Error initializing charts: ', err);
  }

  // ==========================================================================
  // Requests list rendering (Dashboard Tab)
  // ==========================================================================
  function renderRequestsList() {
    pendingRequestsList.innerHTML = '';
    requestsCountBadge.innerText = state.pendingRequests.length;
    
    if (state.pendingRequests.length === 0) {
      pendingRequestsList.innerHTML = `
        <div class="empty-state" style="text-align: center; padding: 20px; color: var(--text-muted); font-weight: 700;">
          🎉 Không có yêu cầu nào đang chờ duyệt!
        </div>
      `;
      requestsCountBadge.style.display = 'none';
      return;
    }
    
    requestsCountBadge.style.display = 'inline-block';
    
    state.pendingRequests.forEach(req => {
      const item = document.createElement('div');
      item.className = 'request-item';
      item.id = `req-${req.id}`;
      
      item.innerHTML = `
        <div class="request-emoji">🎮</div>
        <div class="request-details">
          <div class="request-header">
            <span class="req-title">Xin thêm <strong>${req.duration} phút</strong> chơi game</span>
            <span class="req-time">${req.time}</span>
          </div>
          <p class="req-reason">"${req.reason}"</p>
          <div class="req-actions">
            <button class="btn btn-sm btn-success btn-approve-req" data-id="${req.id}">Duyệt ngay</button>
            <button class="btn btn-sm btn-outline-rose btn-reject-req" data-id="${req.id}">Từ chối</button>
          </div>
        </div>
      `;
      
      // Bind approve/reject button events
      item.querySelector('.btn-approve-req').addEventListener('click', () => handleApproveRequest(req.id));
      item.querySelector('.btn-reject-req').addEventListener('click', () => handleRejectRequest(req.id));
      
      pendingRequestsList.appendChild(item);
    });
  }

  function handleApproveRequest(id) {
    const req = state.pendingRequests.find(r => r.id === id);
    if (!req) return;
    
    // Add time to child screen time limit
    state.screenTimeLimit += req.duration;
    
    // Remove request
    state.pendingRequests = state.pendingRequests.filter(r => r.id !== id);
    
    showToast('Phê duyệt thành công', `Đã cộng thêm ${req.duration} phút cho bé Gia Bảo.`, 'success');
    addAlert('Duyệt yêu cầu', `Cho phép Gia Bảo dùng thêm ${req.duration} phút`, 'info');
    
    // Update UIs
    renderRequestsList();
    updateScreenTimeLabels();
    syncChildSimulator();
    updateDashboardUI();
  }

  function handleRejectRequest(id) {
    const req = state.pendingRequests.find(r => r.id === id);
    if (!req) return;
    
    // Remove request
    state.pendingRequests = state.pendingRequests.filter(r => r.id !== id);
    
    showToast('Đã từ chối', `Không phê duyệt yêu cầu xin thêm giờ của bé.`, 'info');
    addAlert('Từ chối yêu cầu', `Từ chối yêu cầu xin chơi thêm của Gia Bảo`, 'warning');
    
    // Update UIs
    renderRequestsList();
    syncChildSimulator();
  }

  // Initial render requests
  renderRequestsList();

  function updateScreenTimeLabels() {
    const limitHrs = state.screenTimeLimit / 60;
    inputTotalLimit.value = limitHrs;
    lblTotalLimit.innerText = limitHrs === 0 ? 'Khóa' : limitHrs;
    
    const todayUsed = state.screenTimeToday;
    const limit = state.screenTimeLimit;
    const left = limit - todayUsed;
    
    if (left > 0) {
      dashScreenTime.innerText = formatMinutes(todayUsed);
      const subLabel = document.querySelector('.stat-card:first-child .stat-sub');
      subLabel.className = 'stat-sub text-success';
      subLabel.innerText = `Còn lại ${formatMinutes(left)}`;
      
      // Update phone simulator
      phoneTimeLeft.innerHTML = `Hôm nay còn: <strong>${formatMinutes(left)}</strong>`;
    } else {
      dashScreenTime.innerText = formatMinutes(todayUsed);
      const subLabel = document.querySelector('.stat-card:first-child .stat-sub');
      subLabel.className = 'stat-sub text-danger';
      subLabel.innerText = 'Đã hết thời gian dùng máy! ⚠️';
      
      // Update phone simulator
      phoneTimeLeft.innerHTML = `<span class="text-danger">Đã hết giờ sử dụng</span>`;
    }
  }

  function formatMinutes(mins) {
    if (mins <= 0) return '0 phút';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} phút`;
    if (m === 0) return `${h} giờ`;
    return `${h} giờ ${m} phút`;
  }

  function updateDashboardUI() {
    if (state.sleepMode) {
      dashStatusEmoji.innerText = '🌙';
      dashStatusText.innerText = 'Chế độ Ngủ';
      dashStatusSub.innerText = 'Máy của bé đã tự động khóa';
    } else if (state.studyMode) {
      dashStatusEmoji.innerText = '📖';
      dashStatusText.innerText = 'Đang Học Bài';
      dashStatusSub.innerText = 'Chế độ học tập tự động';
    } else {
      dashStatusEmoji.innerText = '🎮';
      dashStatusText.innerText = 'Đang Giải Trí';
      dashStatusSub.innerText = 'Bé được tự do chơi trong giờ';
    }
    
    dashLocationText.innerText = state.childCurrentLoc === 'school' ? 'Trường học' : 
                                state.childCurrentLoc === 'home' ? 'Nhà riêng' : 'Ngoại vi';
  }

  // Run initial calculations
  updateScreenTimeLabels();
  updateDashboardUI();

  // ==========================================================================
  // Child Simulator Interactions
  // ==========================================================================

  // Update simulator clock real-time
  function updatePhoneClock() {
    const now = new Date();
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    phoneClock.innerText = `${hrs}:${mins}`;
  }
  setInterval(updatePhoneClock, 1000);
  updatePhoneClock(); // initial run

  // Synchronize Parent settings onto Child device simulator screen
  function syncChildSimulator() {
    // Clear screen classes
    childPhoneScreen.classList.remove('emergency-locked', 'study-locked', 'sleep-locked');
    
    // Hide all phone views first
    const phoneViews = document.querySelectorAll('.phone-view');
    phoneViews.forEach(v => v.classList.remove('active'));
    
    // Lock screen priorities:
    // 1. Emergency lock active
    // 2. Sleep mode active
    // 3. Daily time limit reached
    const timeLeft = state.screenTimeLimit - state.screenTimeToday;
    
    if (state.isEmergencyLocked) {
      // Show Emergency Lock screen
      phoneViewLocked.classList.add('active');
      lockScreenMessage.innerText = 'Bố mẹ đã khóa điện thoại để bảo vệ mắt và sức khỏe của con.';
      document.querySelector('#phone-view-locked .lock-emoji').innerText = '🔒';
      document.querySelector('#phone-view-locked h3').innerText = 'Thiết bị Đã khóa!';
    } 
    else if (state.sleepMode) {
      // Show Bedtime screen
      phoneViewLocked.classList.add('active');
      lockScreenMessage.innerText = 'Đã đến giờ đi ngủ rồi con yêu! Cất điện thoại để ngủ ngon nhé. 💤';
      document.querySelector('#phone-view-locked .lock-emoji').innerText = '🌙';
      document.querySelector('#phone-view-locked h3').innerText = 'Giờ Ngủ Ngon Rồi!';
    }
    else if (timeLeft <= 0) {
      // Show Out of time screen
      phoneViewLocked.classList.add('active');
      lockScreenMessage.innerText = 'Con đã sử dụng hết thời gian cho phép của ngày hôm nay.';
      document.querySelector('#phone-view-locked .lock-emoji').innerText = '⏰';
      document.querySelector('#phone-view-locked h3').innerText = 'Hết thời gian sử dụng!';
    }
    else {
      // Normal / Study mode view
      phoneViewHome.classList.add('active');
      
      // Update app icons locks
      const tiktokApp = document.getElementById('phone-app-tiktok');
      const youtubeApp = document.getElementById('phone-app-youtube');
      const robloxApp = document.getElementById('phone-app-roblox');
      
      // TikTok lock status
      if (state.studyMode || state.appControls.tiktok === 'block') {
        tiktokApp.classList.add('blocked');
      } else {
        tiktokApp.classList.remove('blocked');
      }
      
      // YouTube lock status
      if (state.studyMode || state.appControls.youtube === 'block') {
        youtubeApp.classList.add('blocked');
      } else {
        youtubeApp.classList.remove('blocked');
      }
      
      // Roblox lock status
      if (state.studyMode || state.appControls.roblox === 'block') {
        robloxApp.classList.add('blocked');
      } else {
        robloxApp.classList.remove('blocked');
      }
    }
  }

  // Run initial simulator setup
  syncChildSimulator();

  // Child clicks on App Icons inside simulator
  const appIcons = document.querySelectorAll('.phone-app-icon-wrapper');
  appIcons.forEach(app => {
    app.addEventListener('click', () => {
      const appName = app.getAttribute('data-app');
      
      if (app.classList.contains('blocked')) {
        // App is blocked
        if (state.studyMode && (appName === 'tiktok' || appName === 'youtube' || appName === 'roblox')) {
          // Blocked due to study mode
          phoneViewHome.classList.remove('active');
          phoneViewStudyMode.classList.add('active');
          showToast('Truy cập bị chặn', 'Con vừa mở một ứng dụng giải trí trong giờ học tập.', 'warning');
          addAlert('Cố gắng mở app', `Gia Bảo cố mở ứng dụng giải trí <strong>${appName.toUpperCase()}</strong> trong giờ học`, 'warning');
        } else {
          // Blocked by parental app blocker setting
          showToast('Ứng dụng bị cấm', `Ứng dụng này đã bị bố mẹ chặn hoàn toàn.`, 'danger');
          addAlert('Cố mở app cấm', `Bé cố mở ứng dụng bị chặn <strong>${appName.toUpperCase()}</strong>`, 'danger');
        }
      } else {
        // App allowed
        showToast('Khởi chạy ứng dụng', `Đang mở ứng dụng ${appName.toUpperCase()} trên trình mô phỏng...`, 'success');
      }
    });
  });

  // Simulator Home indicator button click
  phoneHomeBtn.addEventListener('click', () => {
    // Return to child main screen if not hard locked
    const timeLeft = state.screenTimeLimit - state.screenTimeToday;
    if (!state.isEmergencyLocked && !state.sleepMode && timeLeft > 0) {
      phoneViewStudyMode.classList.remove('active');
      phoneViewLocked.classList.remove('active');
      phoneViewHome.classList.add('active');
    } else {
      showToast('Thông báo mô phỏng', 'Điện thoại đang trong chế độ khóa, không thể về màn hình chính.', 'warning');
    }
  });

  btnGoBackStudy.addEventListener('click', () => {
    phoneViewStudyMode.classList.remove('active');
    phoneViewHome.classList.add('active');
  });

  // Simulator Request Time buttons (popup modal)
  btnChildAskTime.addEventListener('click', () => {
    openAskTimeModal();
  });
  
  btnChildAskTimeLock.addEventListener('click', () => {
    openAskTimeModal();
  });

  function openAskTimeModal() {
    askTimeModal.classList.add('active');
    txtAskReason.value = '';
  }

  btnCloseAskModal.addEventListener('click', () => {
    askTimeModal.classList.remove('active');
  });

  // Handle request submission
  btnSubmitTimeRequest.addEventListener('click', () => {
    const duration = parseInt(selectAskDuration.value);
    const reason = txtAskReason.value.trim() || 'Con làm xong việc rồi, xin thêm giờ ạ!';
    
    // Create request
    const newReq = {
      id: state.pendingRequests.length + 1,
      type: 'time',
      duration: duration,
      reason: reason,
      time: 'Vừa xong'
    };
    
    state.pendingRequests.push(newReq);
    
    // Close modal
    askTimeModal.classList.remove('active');
    
    // Update parents dashboard
    renderRequestsList();
    
    // Show toast for parent
    showToast('Yêu cầu mới', `Bé vừa gửi yêu cầu xin thêm ${duration} phút chơi điện thoại.`, 'info');
  });

});
