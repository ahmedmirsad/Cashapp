// ========================================
// ✅ FINAL WORKING VERSION - Cash Rain Bot
// Bot: @cashapp1929_bot
// ========================================

// ✅ নতুন Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyB4B4UMAadOq1S0NI_xxTGfzjqwROZlEuw",
  authDomain: "fir-1612d.firebaseapp.com",
  databaseURL: "https://fir-1612d-default-rtdb.firebaseio.com",
  projectId: "fir-1612d",
  storageBucket: "fir-1612d.firebasestorage.app",
  messagingSenderId: "293429558703",
  appId: "1:293429558703:web:d6a05e73aa0e5af069835a"
};

// ✅ আপনার Bot Username
const botUsername = "cashapp1929_bot";

// ✅ Ad Links (20 tasks এর জন্য)
const adLinks = {
    101: "https://t.me/your_channel", // Special Task 1
    102: "https://youtube.com/@your_channel", // Special Task 2
    1: "https://example.com/ad-1",
    2: "https://example.com/ad-2",
    3: "https://example.com/ad-3",
    4: "https://example.com/ad-4",
    5: "https://example.com/ad-5",
    6: "https://example.com/ad-6",
    7: "https://example.com/ad-7",
    8: "https://example.com/ad-8",
    9: "https://example.com/ad-9",
    10: "https://example.com/ad-10",
    11: "https://example.com/ad-11",
    12: "https://example.com/ad-12",
    13: "https://example.com/ad-13",
    14: "https://example.com/ad-14",
    15: "https://example.com/ad-15",
    16: "https://example.com/ad-16",
    17: "https://example.com/ad-17",
    18: "https://example.com/ad-18"
};

// ========================================
// INITIALIZATION
// ========================================

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let tg = window.Telegram?.WebApp;
if (tg) {
    tg.expand();
    tg.ready();
}

// ✅ Enhanced Referral Detection
function getReferrerId() {
    let referrerId = tg?.initDataUnsafe?.start_param;
    
    if (!referrerId) {
        const urlParams = new URLSearchParams(window.location.search);
        referrerId = urlParams.get('tgWebAppStartParam') || urlParams.get('start');
    }
    
    if (!referrerId && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        referrerId = hashParams.get('tgWebAppStartParam');
    }
    
    if (referrerId) {
        referrerId = referrerId.replace(/^(ref_|r_)/, '');
    }
    
    return referrerId;
}

// ✅ Debug Info
console.log("=== CASH RAIN BOT DEBUG ===");
console.log("✅ Telegram Available:", !!tg);
console.log("✅ User ID:", tg?.initDataUnsafe?.user?.id);
console.log("✅ User Name:", tg?.initDataUnsafe?.user?.first_name);
console.log("✅ Start Param:", tg?.initDataUnsafe?.start_param);
console.log("✅ Referrer ID:", getReferrerId());
console.log("✅ Firebase Project:", firebaseConfig.projectId);
console.log("✅ Bot Username:", botUsername);
console.log("==========================");

// ========================================
// APP STATE
// ========================================

const appState = {
    balance: 0,
    completedTasks: 0,
    totalReferrals: 0,
    referEarnings: 0,
    totalWithdrawn: 0,
    selectedPaymentMethod: null,
    tasks: [],
    userId: tg?.initDataUnsafe?.user?.id?.toString() || "guest_" + Date.now(),
    userName: tg?.initDataUnsafe?.user?.first_name || "ব্যবহারকারী",
    userPhoto: tg?.initDataUnsafe?.user?.photo_url || "./assets/user-avatar-default.jpg",
    lastTaskDate: null,
    completedTasksToday: []
};

console.log("👤 Current User ID:", appState.userId);

// ========================================
// DATABASE FUNCTIONS
// ========================================

async function loadUserData() {
    try {
        if (appState.userId.startsWith("guest_")) {
            showToast("⚠️ Telegram থেকে খুলুন!");
            console.error("❌ Invalid User ID - Must open from Telegram");
            return;
        }

        const userRef = db.ref("users/" + appState.userId);
        
        // ✅ Real-time listener for instant updates
        userRef.on("value", (snapshot) => {
            const data = snapshot.val();
            if (data) {
                appState.balance = data.balance || 0;
                appState.completedTasks = data.completedTasks || 0;
                appState.totalWithdrawn = data.totalWithdrawn || 0;
                appState.totalReferrals = data.totalReferrals || 0;
                appState.referEarnings = data.referEarnings || 0;
                appState.lastTaskDate = data.lastTaskDate ? new Date(data.lastTaskDate) : null;
                appState.completedTasksToday = data.completedTasksToday || [];
                
                checkDailyReset();
                updateUIProfile(data.name || appState.userName, appState.userPhoto);
                updateBalance();
                
                console.log("🔄 Real-time update - Balance:", appState.balance, "Referrals:", appState.totalReferrals);
            }
        });
        
        const snapshot = await userRef.once("value");
        const data = snapshot.val();
        const referrerId = getReferrerId();

        console.log("=== USER CHECK ===");
        console.log("Existing User:", !!data);
        console.log("Referrer ID:", referrerId);
        console.log("==================");

        if (!data) {
            // ✅ NEW USER
            console.log("🆕 Creating new user account");
            
            appState.balance = 50;
            const fullName = `${tg?.initDataUnsafe?.user?.first_name || 'User'} ${tg?.initDataUnsafe?.user?.last_name || ''}`.trim();

            const newUser = {
                id: appState.userId,
                name: fullName,
                balance: 50,
                completedTasks: 0,
                totalWithdrawn: 0,
                totalReferrals: 0,
                referEarnings: 0,
                lastTaskDate: new Date().toISOString(),
                completedTasksToday: [],
                joinDate: new Date().toISOString(),
                referredBy: referrerId || null
            };

            // ✅ Save user first
            await userRef.set(newUser);
            console.log("✅ User saved to database");

            // ✅ Process referral bonus (with delay for database sync)
            if (referrerId && 
                referrerId !== appState.userId && 
                referrerId !== 'undefined' && 
                referrerId !== 'null' && 
                referrerId.length > 3) {
                
                console.log("🎁 Processing referral bonus...");
                
                setTimeout(async () => {
                    const success = await giveReferralBonus(referrerId, appState.userId, fullName);
                    if (success) {
                        showToast("✅ রেফার বোনাস যোগ হয়েছে!");
                    } else {
                        showToast("❌ রেফার প্রসেস সমস্যা");
                    }
                }, 1000);
            } else {
                console.log("ℹ️ No valid referrer");
            }

            updateUIProfile(fullName, appState.userPhoto);
            showToast("স্বাগতম! ৫০ টাকা বোনাস পেয়েছেন।");
        } else {
            console.log("✅ Existing user loaded");
        }

        // ✅ Generate referral link
        const myReferLink = `https://t.me/${botUsername}?start=ref_${appState.userId}`;
        const referInput = document.getElementById('referLink');
        if (referInput) referInput.value = myReferLink;
        
        console.log("🔗 Your Referral Link:", myReferLink);

        updateBalance();
        renderTasks();
    } catch (error) {
        console.error("❌ Load Error:", error);
        console.error("Error details:", error.message);
        showToast("ডাটা লোড সমস্যা: " + error.message);
    }
}

async function giveReferralBonus(refId, newUserId, newUserName) {
    try {
        console.log("=== REFERRAL BONUS ===");
        console.log("Referrer:", refId);
        console.log("New User:", newUserId);
        
        const refRef = db.ref("users/" + refId);
        const snapshot = await refRef.once("value");
        
        if (!snapshot.exists()) {
            console.error("❌ Referrer not found:", refId);
            return false;
        }
        
        const data = snapshot.val();
        console.log("✅ Referrer found:", data.name);
        console.log("Current: Balance=৳" + data.balance + ", Referrals=" + data.totalReferrals);
        
        const newBalance = (data.balance || 0) + 50;
        const newTotalReferrals = (data.totalReferrals || 0) + 1;
        const newReferEarnings = (data.referEarnings || 0) + 50;
        
        // ✅ Update referrer
        await refRef.update({
            balance: newBalance,
            totalReferrals: newTotalReferrals,
            referEarnings: newReferEarnings,
            lastUpdated: new Date().toISOString()
        });
        
        console.log("✅ Updated: Balance=৳" + newBalance + ", Referrals=" + newTotalReferrals);
        
        // ✅ Save history
        await db.ref(`referrals/${refId}`).push({
            referredUserId: newUserId,
            referredUserName: newUserName,
            bonus: 50,
            timestamp: new Date().toISOString()
        });
        
        // ✅ Create notification
        await db.ref(`notifications/${refId}`).push({
            type: "referral",
            message: `${newUserName} আপনার রেফার লিংক দিয়ে জয়েন করেছে! +৳৫০`,
            timestamp: new Date().toISOString(),
            read: false
        });
        
        console.log("✅ Referral bonus complete!");
        return true;
        
    } catch (e) { 
        console.error("❌ Referral error:", e);
        return false;
    }
}

async function syncData() {
    try {
        await db.ref("users/" + appState.userId).update({
            balance: appState.balance,
            completedTasks: appState.completedTasks,
            totalWithdrawn: appState.totalWithdrawn,
            lastTaskDate: appState.lastTaskDate ? appState.lastTaskDate.toISOString() : null,
            completedTasksToday: appState.completedTasksToday,
            lastActive: new Date().toISOString()
        });
    } catch (e) { 
        console.error("Sync Error:", e); 
    }
}

// ========================================
// UI FUNCTIONS
// ========================================

function checkDailyReset() {
    if (!appState.lastTaskDate) return;
    const now = new Date();
    const lastDate = new Date(appState.lastTaskDate);
    if (now.toDateString() !== lastDate.toDateString()) {
        appState.completedTasksToday = [];
        appState.lastTaskDate = now;
    }
}

function updateUIProfile(name, photo) {
    if (document.getElementById('userName')) document.getElementById('userName').textContent = name;
    if (document.getElementById('profileName')) document.getElementById('profileName').textContent = name;
    const avatars = document.querySelectorAll('.profile-avatar, .profile-avatar-large img');
    avatars.forEach(img => img.src = photo);
}

function updateBalance() {
    const balAmt = document.getElementById('balanceAmount');
    if (balAmt) animateCounter(balAmt, appState.balance);
    
    if (document.getElementById('withdrawBalance')) document.getElementById('withdrawBalance').textContent = appState.balance;
    if (document.getElementById('profileBalance')) document.getElementById('profileBalance').textContent = appState.balance;
    if (document.getElementById('completedTasks')) document.getElementById('completedTasks').textContent = appState.completedTasks;
    if (document.getElementById('totalWithdrawn')) document.getElementById('totalWithdrawn').textContent = appState.totalWithdrawn;
    if (document.getElementById('totalReferrals')) document.getElementById('totalReferrals').textContent = appState.totalReferrals;
    if (document.getElementById('profileReferrals')) document.getElementById('profileReferrals').textContent = appState.totalReferrals;
    if (document.getElementById('referEarnings')) document.getElementById('referEarnings').textContent = appState.referEarnings;
}

function animateCounter(element, target) {
    if (!element) return;
    const duration = 1000;
    const start = parseInt(element.textContent) || 0;
    const increment = (target - start) / (duration / 16);
    let current = start;
    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= target) || (increment < 0 && current <= target)) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current);
    }, 16);
}

function showPage(pageName) {
    const pages = document.querySelectorAll('.page');
    const navItems = document.querySelectorAll('.nav-item');
    pages.forEach(page => {
        page.classList.remove('active');
        if (page.id === `${pageName}Page`) page.classList.add('active');
    });
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.page === pageName) item.classList.add('active');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// ========================================
// TASKS
// ========================================

function generateTasks() {
    const tasks = [];
    tasks.push({ id: 101, icon: 'fa-telegram', title: 'Telegram Join (Special)', reward: 120, isSpecial: true });
    tasks.push({ id: 102, icon: 'fa-youtube', title: 'YouTube Subscribe (Special)', reward: 120, isSpecial: true });
    for (let i = 1; i <= 18; i++) {
        tasks.push({ id: i, icon: 'fa-play-circle', title: `টাস্ক ${i} সম্পূর্ণ করুন`, reward: 25, isSpecial: false });
    }
    return tasks;
}
appState.tasks = generateTasks();

function renderTasks() {
    const tasksList = document.getElementById('tasksList');
    if (!tasksList) return;
    tasksList.innerHTML = '';
    
    appState.tasks.forEach(task => {
        const isCompleted = appState.completedTasksToday.includes(task.id);
        const taskItem = document.createElement('div');
        taskItem.className = 'task-item';
        taskItem.innerHTML = `
            <div class="task-icon ${task.isSpecial ? 'bg-yellow-500 text-black' : ''}"><i class="fab ${task.icon}"></i></div>
            <div class="task-info">
                <div class="task-title">${task.title}</div>
                <div class="task-reward">৳${task.reward}</div>
            </div>
            <button class="task-btn ${isCompleted ? 'completed' : ''}" data-task-id="${task.id}">
                ${isCompleted ? '<i class="fas fa-check"></i> সম্পূর্ণ' : 'দেখুন'}
            </button>
        `;
        tasksList.appendChild(taskItem);
        const btn = taskItem.querySelector('.task-btn');
        if (!isCompleted) btn.addEventListener('click', () => openTaskModal(task));
    });
}

let currentTask = null;
let timerInterval = null;
let adStartTime = null;

function openTaskModal(task) {
    if (appState.completedTasksToday.length >= 20) {
        showToast('আজকের সব টাস্ক শেষ!');
        return;
    }
    currentTask = task;
    adStartTime = Date.now();
    
    const tModal = document.getElementById('taskModal');
    if (tModal) tModal.style.display = 'flex';
    document.getElementById('taskModalTitle').textContent = task.title;
    document.getElementById('taskModalDesc').textContent = 'সম্পূর্ণ ৩০ সেকেন্ড অপেক্ষা করুন';
    document.getElementById('claimRewardBtn').style.display = 'none';
    document.getElementById('taskStatus').textContent = 'অপেক্ষা করুন...';
    
    const adLink = adLinks[task.id] || "https://telegram.org";
    if (tg) tg.openLink(adLink);
    else window.open(adLink, '_blank');
    
    startTimer();
}

function startTimer() {
    let seconds = 30;
    const timerCircle = document.getElementById('timerCircle');
    const circumference = 2 * Math.PI * 45;
    
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        seconds--;
        document.getElementById('timerSeconds').textContent = seconds;
        const offset = circumference - (seconds / 30) * circumference;
        if (timerCircle) timerCircle.style.strokeDashoffset = offset;
        
        if (seconds <= 0) {
            clearInterval(timerInterval);
            document.getElementById('taskStatus').textContent = 'টাস্ক সম্পূর্ণ!';
            document.getElementById('claimRewardBtn').style.display = 'block';
        }
    }, 1000);
}

// ========================================
// EVENT LISTENERS
// ========================================

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        showPage(item.dataset.page);
    });
});

document.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        showPage(item.dataset.page);
    });
});

document.getElementById('closeTaskModal')?.addEventListener('click', () => {
    if ((Date.now() - adStartTime) / 1000 < 30 && currentTask) {
        showToast('⚠️ ৩০ সেকেন্ড অপেক্ষা করুন!');
        return;
    }
    document.getElementById('taskModal').style.display = 'none';
    if (timerInterval) clearInterval(timerInterval);
    currentTask = null;
});

document.getElementById('claimRewardBtn')?.addEventListener('click', async () => {
    if (currentTask) {
        if ((Date.now() - adStartTime) / 1000 < 30) {
            showToast('⚠️ সম্পূর্ণ ৩০ সেকেন্ড অপেক্ষা করুন!');
            return;
        }
        
        appState.balance += currentTask.reward;
        appState.completedTasks++;
        appState.completedTasksToday.push(currentTask.id);
        appState.lastTaskDate = new Date();
        
        updateBalance();
        renderTasks();
        await syncData();
        
        showToast(`৳${currentTask.reward} যোগ হয়েছে!`);
        document.getElementById('taskModal').style.display = 'none';
        currentTask = null;
    }
});

document.getElementById('withdrawBtn')?.addEventListener('click', async () => {
    const account = document.getElementById('accountNumber').value.trim();
    const amount = parseInt(document.getElementById('withdrawAmount').value);
    
    if (!appState.selectedPaymentMethod) return showToast('পেমেন্ট মেথড সিলেক্ট করুন');
    if (account.length !== 11) return showToast('সঠিক নম্বর দিন');
    if (amount < 1200) return showToast('সর্বনিম্ন ৳১২০০');
    if (amount > appState.balance) return showToast('পর্যাপ্ত ব্যালেন্স নেই');
    if (appState.totalReferrals < 10) return showToast('১০টি রেফার প্রয়োজন!');
    if (appState.completedTasks < 20) return showToast('২০টি টাস্ক সম্পূর্ণ করুন!');

    await db.ref("withdrawals").push({
        userId: appState.userId,
        userName: appState.userName,
        amount, method: appState.selectedPaymentMethod,
        number: account, status: "Pending",
        date: new Date().toISOString()
    });

    appState.balance -= amount;
    appState.totalWithdrawn += amount;
    updateBalance();
    await syncData();
    showToast('উইথড্র রিকোয়েস্ট সফল!');
});

document.querySelectorAll('.payment-option').forEach(option => {
    option.addEventListener('click', () => {
        document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('selected'));
        option.classList.add('selected');
        appState.selectedPaymentMethod = option.dataset.method;
    });
});

document.getElementById('copyBtn')?.addEventListener('click', () => {
    const referLink = document.getElementById('referLink');
    referLink.select();
    document.execCommand('copy');
    showToast('লিংক কপি হয়েছে!');
});

document.getElementById('shareBtn')?.addEventListener('click', () => {
    const referLink = document.getElementById('referLink').value;
    const shareText = 'Cash Rain অ্যাপে যোগ দিয়ে টাকা আয় করুন!';
    if (tg) {
        tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(referLink)}&text=${encodeURIComponent(shareText)}`);
    } else {
        window.open(`https://t.me/share/url?url=${encodeURIComponent(referLink)}&text=${encodeURIComponent(shareText)}`, '_blank');
    }
});

document.getElementById('acceptNotice')?.addEventListener('click', () => {
    document.getElementById('noticeModal').style.display = 'none';
});

// ========================================
// START APP
// ========================================

loadUserData();