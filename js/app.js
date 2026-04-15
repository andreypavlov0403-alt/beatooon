import { init3D, setProgress, dispose3D } from './3d-cube.js';
import { filterMapByConcrete, resetMapFilter } from './yandex-map.js';
import { t, setLanguage, getLanguage } from './locales.js';
import { concreteData } from './concrete-data.js';

// Переменные для хранения 3D сцен сравнения
let compare3DContainers = [];
let compare3DInitialized = [false, false];

document.addEventListener('DOMContentLoaded', function() {
    // ===== ЭЛЕМЕНТЫ DOM =====
    const elements = {
        grid: document.getElementById('gridContainer'),
        panel: document.getElementById('detailPanel'),
        closeBtn: document.getElementById('closePanelBtn'),
        currentClassTitle: document.getElementById('currentClassTitle'),
        currentStrength: document.getElementById('currentStrength'),
        currentUsage: document.getElementById('currentUsage'),
        cubeState: document.getElementById('cubeState'),
        progressFill: document.getElementById('progressFill'),
        testBtn: document.getElementById('testBtn'),
        resultBlock: document.getElementById('resultBlock'),
        resultMsg: document.getElementById('resultMsg'),
        compInfo: document.getElementById('compInfo'),
        compTitle: document.getElementById('compTitle'),
        compDesc: document.getElementById('compDesc'),
        frameIndicator: document.getElementById('frameIndicator'),
        progressSlider: document.getElementById('progressSlider'),
        compareGroup: document.getElementById('compareGroup'),
        langRu: document.getElementById('langRu'),
        langEn: document.getElementById('langEn'),
        headerTitle: document.querySelector('h1'),
        headerSpan: document.querySelector('h1 span'),
        headerSubhead: document.querySelector('.subhead'),
        gridHeaderH2: document.querySelector('.grid-header h2'),
        gridHint: document.getElementById('gridHint'),
        strengthLabel: document.querySelector('.strength-label'),
        strengthUnit: document.querySelector('.strength-value small'),
        usageLabel: document.querySelector('.desc-title'),
        footerText: document.querySelector('footer p'),
        // Элементы для сравнения
        compareToggleBtn: document.getElementById('compareToggleBtn'),
        comparePanel: document.getElementById('comparePanel'),
        closeCompareBtn: document.getElementById('closeCompareBtn'),
        compareContainer: document.getElementById('compareContainer'),
        compareTestBtn: document.getElementById('compareTestBtn'),
        compareResetBtn: document.getElementById('compareResetBtn'),
        compareTitle: document.getElementById('compareTitle'),
        compareDiff: document.getElementById('compareDiff'),
        compareChartContainer: document.getElementById('compareChartContainer'),
        compareChartCanvas: document.getElementById('compareChart'),
        // Остальные элементы
        themeToggle: document.getElementById('themeToggle'),
        favoritesToggle: document.getElementById('favoritesToggle'),
        loadInput: document.getElementById('loadInput'),
        applyLoadBtn: document.getElementById('applyLoadBtn'),
        chartCanvas: document.getElementById('strengthChart'),
        sortSelect: document.getElementById('sortSelect'),
        filterSelect: document.getElementById('filterSelect'),
        stageMicro: document.getElementById('stageMicro'),
        stageCracks: document.getElementById('stageCracks'),
        stageFractures: document.getElementById('stageFractures'),
        stageFailure: document.getElementById('stageFailure'),
        // Элементы таблицы сравнения
        compClass1Title: document.getElementById('compClass1Title'),
        compClass2Title: document.getElementById('compClass2Title'),
        compStrength1: document.getElementById('compStrength1'),
        compStrength2: document.getElementById('compStrength2'),
        compMicro1: document.getElementById('compMicro1'),
        compMicro2: document.getElementById('compMicro2'),
        compCracks1: document.getElementById('compCracks1'),
        compCracks2: document.getElementById('compCracks2'),
        compFractures1: document.getElementById('compFractures1'),
        compFractures2: document.getElementById('compFractures2'),
        compFailure1: document.getElementById('compFailure1'),
        compFailure2: document.getElementById('compFailure2'),
        compUsage1: document.getElementById('compUsage1'),
        compUsage2: document.getElementById('compUsage2'),
        compDiffValue: document.getElementById('compDiffValue'),
        compPercentValue: document.getElementById('compPercentValue'),
        compStrongerClass: document.getElementById('compStrongerClass'),
        compAdvice: document.getElementById('compAdvice'),
        // 3D контейнер
        threeContainer: document.getElementById('three-container'),
        // Элементы новых модулей
        constructionType: document.getElementById('constructionType'),
        loadValue: document.getElementById('loadValue'),
        conditions: document.getElementById('conditions'),
        recommendBtn: document.getElementById('recommendBtn'),
        recommendResult: document.getElementById('recommendResult'),
        comparatorClassSelect: document.getElementById('comparatorClassSelect'),
        carsStrip: document.getElementById('carsStrip'),
        carsCount: document.getElementById('carsCount'),
        seaBar: document.getElementById('seaBar'),
        seaDepth: document.getElementById('seaDepth')
    };

    // ===== СОСТОЯНИЕ =====
    let state = {
        currentItem: concreteData[3],
        currentProgress: 0,
        animationInterval: null,
        compareItems: [],
        favorites: JSON.parse(localStorage.getItem('concreteFavorites')) || [],
        showFavoritesOnly: false,
        chart: null,
        compareChart: null,
        threeInitialized: false,
        compareAnimationInterval: null
    };

    // ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
    function getStateText(progress) {
        const states = t('frameStates');
        if (progress < 0.2) return states[0];
        if (progress < 0.4) return states[1];
        if (progress < 0.6) return states[2];
        if (progress < 0.8) return states[3];
        if (progress < 0.95) return states[4];
        return states[5];
    }

    function formatPressure(progress, strength) {
        const pressure = (progress * strength).toFixed(1);
        return `${pressure} ${t('unit')}`;
    }

    function updateStages(strength) {
        if (elements.stageMicro) elements.stageMicro.textContent = formatPressure(0.2, strength);
        if (elements.stageCracks) elements.stageCracks.textContent = formatPressure(0.4, strength);
        if (elements.stageFractures) elements.stageFractures.textContent = formatPressure(0.6, strength);
        if (elements.stageFailure) elements.stageFailure.textContent = formatPressure(1.0, strength);
    }

    function loadFrame(progress) {
        progress = Math.min(1, Math.max(0, progress));
        if (state.threeInitialized) setProgress(progress);

        const pressureStr = formatPressure(progress, state.currentItem.strength);
        elements.frameIndicator.textContent = pressureStr;
        elements.cubeState.textContent = getStateText(progress);
        elements.progressFill.style.width = (progress * 100) + '%';
        elements.progressFill.textContent = pressureStr;
        elements.progressSlider.value = progress;

        state.currentProgress = progress;
    }

    function stopAnimation() {
        if (state.animationInterval) {
            clearInterval(state.animationInterval);
            state.animationInterval = null;
        }
        elements.testBtn.disabled = false;
        updateTestButtonText();

        // Сбрасываем классы анимации
        const testArea = document.querySelector('.test-area');
        if (testArea) {
            testArea.classList.remove('animating', 'destroyed');
        }
    }

    function updateTestButtonText() {
        if (state.animationInterval) {
            elements.testBtn.innerHTML = '<span class="btn-icon">⏳</span> ' + t('testBtn');
        } else {
            elements.testBtn.innerHTML = '<span class="btn-icon">🧪</span> ' + t('testBtn');
        }
    }

    // ===== АНИМАЦИЯ РАЗРУШЕНИЯ =====
    function playDestruction() {
        stopAnimation();
        const steps = 60;
        let step = 0;
        const intervalTime = 33;

        elements.testBtn.disabled = true;
        elements.testBtn.innerHTML = '<span class="btn-icon">⏳</span> ' + t('testBtn');
        elements.resultBlock.style.display = 'none';
        elements.compInfo.style.display = 'none';

        // Добавляем класс анимации
        const testArea = document.querySelector('.test-area');
        if (testArea) testArea.classList.add('animating');

        state.animationInterval = setInterval(() => {
            step++;
            const progress = step / steps;

            // Добавляем класс destroyed при полном разрушении
            if (progress >= 1 && testArea) {
                testArea.classList.add('destroyed');
            }

            if (step >= steps) {
                loadFrame(1.0);
                stopAnimation();
                elements.testBtn.innerHTML = '<span class="btn-icon">🔄</span> ' + t('repeatBtn');
                updateResultMessage();
                elements.resultBlock.style.display = 'block';
                if (testArea) testArea.classList.remove('animating');

                // Эффект тряски и вспышки при полном разрушении
                if (testArea) {
                    testArea.classList.add('shake');
                    testArea.addEventListener('animationend', () => {
                        testArea.classList.remove('shake');
                    }, { once: true });
                }

                // Создаём вспышку
                const flash = document.createElement('div');
                flash.className = 'flash-overlay';
                document.body.appendChild(flash);
                flash.addEventListener('animationend', () => flash.remove());

                return;
            }
            loadFrame(progress);
        }, intervalTime);
    }

    function updateResultMessage() {
        elements.resultMsg.textContent = t('resultMsg', {
            class: state.currentItem.class,
            strength: state.currentItem.strength
        });
    }

    // ===== ГРАФИК =====
    function initChart() {
        if (!elements.chartCanvas) return;
        const ctx = elements.chartCanvas.getContext('2d');
        const labels = concreteData.map(d => d.class);
        const strengths = concreteData.map(d => d.strength);

        if (state.chart) state.chart.destroy();
        state.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: t('unit'),
                    data: strengths,
                    backgroundColor: 'rgba(155, 77, 150, 0.7)',
                    borderColor: '#9b4d96',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#e0eef5' } },
                    x: { ticks: { color: '#e0eef5' } }
                },
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: t('chartTitle'), color: '#e0eef5', font: { size: 16 } }
                }
            }
        });
    }

    function updateChartTheme() {
        if (!state.chart) return;
        const isLight = document.body.classList.contains('light-theme');
        const textColor = isLight ? '#1a2f3a' : '#e0eef5';
        const gridColor = isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';
        state.chart.options.scales.y.grid.color = gridColor;
        state.chart.options.scales.y.ticks.color = textColor;
        state.chart.options.scales.x.ticks.color = textColor;
        state.chart.options.plugins.title.color = textColor;
        state.chart.update();
    }

    // ===== СОРТИРОВКА И ФИЛЬТРАЦИЯ =====
    function filterAndSortData() {
        let data = [...concreteData];
        if (state.showFavoritesOnly) data = data.filter(item => state.favorites.includes(item.class));
        const filterValue = elements.filterSelect.value;
        if (filterValue !== 'all') {
            data = data.filter(item => {
                const usage = t('usage.' + item.class).toLowerCase();
                switch (filterValue) {
                    case 'foundation': return usage.includes('фундамент') || usage.includes('foundation');
                    case 'walls': return usage.includes('стен') || usage.includes('перекрыт') || usage.includes('wall') || usage.includes('floor');
                    case 'bridges': return usage.includes('мост') || usage.includes('тоннел') || usage.includes('bridge') || usage.includes('tunnel');
                    case 'highrise': return usage.includes('высот') || usage.includes('небоскреб') || usage.includes('high-rise') || usage.includes('skyscraper');
                    case 'special': return usage.includes('спец') || usage.includes('фортификац') || usage.includes('эксперимент') || usage.includes('special') || usage.includes('fortification') || usage.includes('experimental');
                    default: return true;
                }
            });
        }
        const sortValue = elements.sortSelect.value;
        data.sort((a, b) => {
            switch (sortValue) {
                case 'class-asc': return a.class.localeCompare(b.class);
                case 'class-desc': return b.class.localeCompare(a.class);
                case 'strength-asc': return a.strength - b.strength;
                case 'strength-desc': return b.strength - a.strength;
                default: return 0;
            }
        });
        return data;
    }

    function renderGrid() {
        elements.grid.innerHTML = '';
        const data = filterAndSortData();
        data.forEach(item => {
            const isFavorite = state.favorites.includes(item.class);
            const card = document.createElement('div');
            card.className = 'card';
            card.dataset.class = item.class;
            card.innerHTML = `
                <div class="class-big">${item.class}</div>
                <div class="strength-big">${item.strength} <small>${t('unit')}</small></div>
                <div class="usage-text">${t('usage.' + item.class)}</div>
                <button class="add-compare-btn" data-class="${item.class}" title="${t('addToCompare')}">➕</button>
                <span class="favorite-star ${isFavorite ? 'active' : ''}" data-class="${item.class}" title="${isFavorite ? t('removeFromFavorites') : t('addToFavorites')}">⭐</span>
            `;
            card.addEventListener('click', (e) => {
                if (!e.target.classList.contains('add-compare-btn') && !e.target.classList.contains('favorite-star')) selectClass(item);
            });
            const addBtn = card.querySelector('.add-compare-btn');
            addBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleCompareItem(item);
            });
            const star = card.querySelector('.favorite-star');
            star.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFavorite(item.class);
            });
            elements.grid.appendChild(card);
        });
        updateCompareButtonsState();
    }

    function toggleFavorite(className) {
        const idx = state.favorites.indexOf(className);
        if (idx === -1) state.favorites.push(className);
        else state.favorites.splice(idx, 1);
        localStorage.setItem('concreteFavorites', JSON.stringify(state.favorites));
        renderGrid();
        elements.favoritesToggle.classList.toggle('active', state.showFavoritesOnly);
    }

    function toggleFavoritesFilter() {
        state.showFavoritesOnly = !state.showFavoritesOnly;
        elements.favoritesToggle.classList.toggle('active', state.showFavoritesOnly);
        renderGrid();
    }

    // ===== СРАВНЕНИЕ =====
    function toggleCompareItem(item) {
        const idx = state.compareItems.findIndex(i => i.class === item.class);
        if (idx !== -1) {
            state.compareItems.splice(idx, 1);
        } else {
            if (state.compareItems.length < 2) {
                state.compareItems.push(item);
            } else {
                alert(t('compareMaxError') || 'Можно выбрать не более 2 классов');
                return;
            }
        }
        updateCompareUI();
        updateCompareButtonsState();
        // Активируем/деактивируем кнопку сравнения
        if (elements.compareTestBtn) {
            elements.compareTestBtn.disabled = state.compareItems.length !== 2;
        }
    }

    function updateCompareUI() {
        // Очищаем 3D сцены перед перерисовкой
        disposeCompare3D(0);
        disposeCompare3D(1);
        compare3DInitialized = [false, false];

        elements.compareContainer.innerHTML = '';
        if (state.compareItems.length === 0) {
            addPlaceholder(0); addPlaceholder(1);
            if (elements.comparisonDetails) elements.comparisonDetails.style.display = 'none';
            if (elements.compareTestBtn) elements.compareTestBtn.disabled = true;
            if (state.compareChart) { state.compareChart.destroy(); state.compareChart = null; }
            if (elements.compareChartContainer) elements.compareChartContainer.style.display = 'none';
        } else if (state.compareItems.length === 1) {
            renderCompareItem(state.compareItems[0], 0);
            addPlaceholder(1);
            if (elements.comparisonDetails) elements.comparisonDetails.style.display = 'none';
            if (elements.compareTestBtn) elements.compareTestBtn.disabled = true;
            if (elements.compareChartContainer) elements.compareChartContainer.style.display = 'none';
        } else {
            renderCompareItem(state.compareItems[0], 0);
            renderCompareItem(state.compareItems[1], 1);
            showComparisonDetails();
            showComparisonChart();
            if (elements.compareTestBtn) elements.compareTestBtn.disabled = false;
        }
    }

    function addPlaceholder(idx) {
        const ph = document.createElement('div');
        ph.className = 'compare-item';
        ph.innerHTML = `<div class="compare-placeholder">${t(idx === 0 ? 'comparePlaceholder1' : 'comparePlaceholder2')}</div>`;
        elements.compareContainer.appendChild(ph);
    }

    function renderCompareItem(item, idx) {
        const div = document.createElement('div');
        div.className = 'compare-item';
        const sc = document.createElement('div');
        sc.className = 'sprite-container';
        sc.id = `compare3DContainer${idx}`;
        sc.style.width = '100%';
        sc.style.aspectRatio = '1';
        sc.style.borderRadius = 'var(--radius-md)';
        sc.style.overflow = 'hidden';

        const press = document.createElement('div');
        press.className = 'compare-pressure';
        press.id = `comparePressure${idx}`;
        press.textContent = formatPressure(0, item.strength);

        const strength = document.createElement('div');
        strength.className = 'strength-info';
        strength.innerHTML = `${item.strength} <small>${t('unit')}</small>`;

        const usage = document.createElement('div');
        usage.className = 'usage-info';
        usage.textContent = t('usage.' + item.class);

        const maxStr = Math.max(...concreteData.map(d => d.strength));
        const perc = (item.strength / maxStr) * 100;
        const bar = document.createElement('div');
        bar.className = 'strength-bar-container';
        const fill = document.createElement('div');
        fill.className = 'strength-bar-fill';
        fill.style.width = perc + '%';
        bar.appendChild(fill);

        const remove = document.createElement('button');
        remove.className = 'add-compare-btn selected';
        remove.textContent = '➖';
        remove.title = t('removeFromCompare');
        remove.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleCompareItem(item);
        });

        div.append(sc, press, strength, bar, usage, remove);
        elements.compareContainer.appendChild(div);

        // Инициализация 3D с задержкой для рендера DOM
        requestAnimationFrame(() => {
            if (sc && sc.parentNode) {
                init3D(sc);
                compare3DInitialized[idx] = true;
            }
        });
    }

    function disposeCompare3D(idx) {
        const container = document.getElementById(`compare3DContainer${idx}`);
        if (container) {
            // Удаляем canvas из контейнера
            const canvas = container.querySelector('canvas');
            if (canvas) canvas.remove();
            compare3DInitialized[idx] = false;
        }
    }

    function showComparisonDetails() {
        if (state.compareItems.length !== 2) return;
        const [i1, i2] = state.compareItems;
        const s1 = i1.strength, s2 = i2.strength;
        const diff = Math.abs(s1 - s2).toFixed(1);
        const percent = ((diff / Math.min(s1, s2)) * 100).toFixed(1);
        const stronger = s1 > s2 ? i1 : i2;

        if (elements.compClass1Title) elements.compClass1Title.textContent = i1.class;
        if (elements.compClass2Title) elements.compClass2Title.textContent = i2.class;
        if (elements.compStrength1) elements.compStrength1.textContent = s1 + ' ' + t('unit');
        if (elements.compStrength2) elements.compStrength2.textContent = s2 + ' ' + t('unit');
        if (elements.compMicro1) elements.compMicro1.textContent = formatPressure(0.2, s1);
        if (elements.compMicro2) elements.compMicro2.textContent = formatPressure(0.2, s2);
        if (elements.compCracks1) elements.compCracks1.textContent = formatPressure(0.4, s1);
        if (elements.compCracks2) elements.compCracks2.textContent = formatPressure(0.4, s2);
        if (elements.compFractures1) elements.compFractures1.textContent = formatPressure(0.6, s1);
        if (elements.compFractures2) elements.compFractures2.textContent = formatPressure(0.6, s2);
        if (elements.compFailure1) elements.compFailure1.textContent = formatPressure(1.0, s1);
        if (elements.compFailure2) elements.compFailure2.textContent = formatPressure(1.0, s2);
        if (elements.compUsage1) elements.compUsage1.textContent = t('usage.' + i1.class);
        if (elements.compUsage2) elements.compUsage2.textContent = t('usage.' + i2.class);
        if (elements.compDiffValue) elements.compDiffValue.textContent = `${diff} ${t('unit')}`;
        if (elements.compPercentValue) elements.compPercentValue.textContent = percent + '%';
        if (elements.compStrongerClass) elements.compStrongerClass.textContent = stronger.class;

        let advice = '';
        if (s1 === s2) advice = t('adviceEqual');
        else {
            const percText = percent + '%';
            if (stronger.class === i1.class) advice = t('adviceFirst', { class1: stronger.class, percent: percText });
            else advice = t('adviceSecond', { class2: stronger.class, percent: percText });
            advice += ' ' + t('adviceFirstByUsage', {
                class1: i1.class, usage1: t('usage.' + i1.class).toLowerCase(),
                class2: i2.class, usage2: t('usage.' + i2.class).toLowerCase()
            });
        }
        if (elements.compAdvice) elements.compAdvice.innerHTML = `<strong>${t('adviceTitle')}:</strong> ${advice}`;
        if (elements.comparisonDetails) elements.comparisonDetails.style.display = 'block';
    }

    function showComparisonChart() {
        if (state.compareItems.length !== 2) return;
        const [i1, i2] = state.compareItems;
        if (!elements.compareChartCanvas) return;
        if (elements.compareChartContainer) elements.compareChartContainer.style.display = 'flex';
        if (state.compareChart) state.compareChart.destroy();
        const ctx = elements.compareChartCanvas.getContext('2d');
        state.compareChart = new Chart(ctx, {
            type: 'doughnut',
            data: { labels: [i1.class, i2.class], datasets: [{ data: [i1.strength, i2.strength], backgroundColor: ['#9b4d96', '#2d5f70'], borderColor: 'white', borderWidth: 2 }] },
            options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom', labels: { color: document.body.classList.contains('light-theme') ? '#1a2f3a' : '#e0eef5', font: { size: 11 }, boxWidth: 10, padding: 8 } }, tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw} ${t('unit')}` } } }, layout: { padding: { top: 5, bottom: 5 } } }
        });
    }

    function updateCompareButtonsState() {
        document.querySelectorAll('.add-compare-btn').forEach(btn => {
            const cls = btn.dataset.class;
            const isSel = state.compareItems.some(i => i.class === cls);
            btn.classList.toggle('selected', isSel);
            btn.textContent = isSel ? '➖' : '➕';
            btn.title = isSel ? t('removeFromCompare') : t('addToCompare');
        });
    }

    function resetCompare() {
        state.compareItems = [];
        // Очищаем 3D сцены
        disposeCompare3D(0);
        disposeCompare3D(1);
        compare3DInitialized = [false, false];
        if (state.compareAnimationInterval) {
            cancelAnimationFrame(state.compareAnimationInterval);
            state.compareAnimationInterval = null;
        }
        updateCompareUI();
        updateCompareButtonsState();
        if (elements.comparisonDetails) elements.comparisonDetails.style.display = 'none';
    }

    function playCompareAnimation() {
        if (state.compareItems.length !== 2) return;
        if (elements.compareTestBtn) elements.compareTestBtn.disabled = true;

        const duration = 2000; // 2 секунды
        const startTime = performance.now();

        const press1 = document.getElementById('comparePressure0');
        const press2 = document.getElementById('comparePressure1');

        function animateCompare(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(1, elapsed / duration);

            // Обновляем 3D сцену
            setProgress(progress);

            if (press1) press1.textContent = formatPressure(progress, state.compareItems[0].strength);
            if (press2) press2.textContent = formatPressure(progress, state.compareItems[1].strength);

            if (progress < 1) {
                state.compareAnimationInterval = requestAnimationFrame(animateCompare);
            } else {
                if (elements.compareTestBtn) elements.compareTestBtn.disabled = false;
            }
        }

        state.compareAnimationInterval = requestAnimationFrame(animateCompare);
    }

    // ===== ИСПЫТАНИЕ НАГРУЗКОЙ =====
    function applyLoad() {
        const load = parseFloat(elements.loadInput.value);
        if (isNaN(load) || load < 0) return;
        const progress = Math.min(1, Math.max(0, load / state.currentItem.strength));
        loadFrame(progress);
    }

    // ===== ВЫБОР КЛАССА =====
    function selectClass(item) {
        stopAnimation();
        if (state.threeInitialized) { dispose3D(); state.threeInitialized = false; }
        state.currentItem = item;
        elements.currentClassTitle.textContent = item.class;
        elements.currentStrength.textContent = item.strength;
        elements.currentUsage.textContent = t('usage.' + item.class);
        updateStages(item.strength);
        document.querySelectorAll('.card').forEach(c => c.classList.remove('selected'));
        const selCard = document.querySelector(`.card[data-class="${item.class}"]`);
        if (selCard) selCard.classList.add('selected');
        if (elements.threeContainer) { init3D(elements.threeContainer); state.threeInitialized = true; }
        if (typeof filterMapByConcrete !== 'undefined') filterMapByConcrete(item.class);
        loadFrame(0);
        updateTestButtonText();
        elements.panel.style.display = 'block';
        elements.resultBlock.style.display = 'none';
        elements.compInfo.style.display = 'none';
        elements.panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ===== СРАВНЕНИЕ В БЛОКЕ РЕЗУЛЬТАТА =====
    function showComparison(type) {
        if (!state.currentItem) return;
        const s = state.currentItem.strength;
        let title = '', desc = '';
        if (type === 'cars') {
            title = t('compareCars');
            desc = t('compCarsDesc', { strength: s, carsCount: (s / 4.41).toFixed(1) });
        } else if (type === 'sea') {
            title = t('compareSea');
            desc = t('compSeaDesc', { strength: s, depth: Math.round(s * 10.2) });
        } else if (type === 'elephants') {
            title = t('compareElephants');
            desc = t('compElephantsDesc', { strength: s, area: ((2*5000*9.8)/(s*1e6)*10000).toFixed(1) });
        }
        elements.compTitle.textContent = title;
        elements.compDesc.textContent = desc;
        elements.compInfo.style.display = 'block';
    }

    // ===== ТЕМА =====
    function toggleTheme() {
        document.body.classList.toggle('light-theme');
        const isLight = document.body.classList.contains('light-theme');
        elements.themeToggle.textContent = isLight ? '☀️' : '🌙';
        elements.themeToggle.title = isLight ? t('themeLight') : t('themeDark');
        updateChartTheme();
        if (state.compareChart) {
            const legendColor = isLight ? '#1a2f3a' : '#e0eef5';
            state.compareChart.options.plugins.legend.labels.color = legendColor;
            state.compareChart.update();
        }
    }

    // ===== НОВЫЕ МОДУЛИ =====
    function recommendMix() {
        if (!elements.constructionType || !elements.loadValue || !elements.conditions) return;

        const construction = elements.constructionType.value;
        const load = parseFloat(elements.loadValue.value);
        const conditions = elements.conditions.value;
        let requiredStrength = load * 1.2;
        let recommendedClass = null;
        for (let i = 0; i < concreteData.length; i++) {
            if (concreteData[i].strength >= requiredStrength) {
                recommendedClass = concreteData[i];
                break;
            }
        }
        if (!recommendedClass) recommendedClass = concreteData[concreteData.length - 1];

        const constructionText = t('constructionType_' + construction);
        let conditionText = '';
        if (conditions === 'normal') conditionText = t('conditions_normal');
        else if (conditions === 'aggressive') conditionText = t('conditions_aggressive');
        else conditionText = t('conditions_freeze');

        const reason = t('recommendReason', {
            construction: constructionText,
            load: load,
            condition: conditionText,
            class: recommendedClass.class,
            strength: recommendedClass.strength
        });

        if (elements.recommendResult) {
            elements.recommendResult.innerHTML = `<strong>${t('recommendResultPrefix')}</strong> ${reason}`;
        }
    }

    function fillClassSelect() {
        if (!elements.comparatorClassSelect) return;
        elements.comparatorClassSelect.innerHTML = '';
        concreteData.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.class;
            opt.textContent = `${c.class} (${c.strength} ${t('unit')})`;
            elements.comparatorClassSelect.appendChild(opt);
        });
    }

    function updateComparator() {
        if (!elements.comparatorClassSelect || !elements.carsStrip || !elements.carsCount || !elements.seaBar || !elements.seaDepth) return;
        const selectedClass = elements.comparatorClassSelect.value;
        const concrete = concreteData.find(c => c.class === selectedClass);
        if (!concrete) return;
        const strength = concrete.strength;
        const carsCount = Math.round(strength / 4.41);
        elements.carsStrip.innerHTML = '';
        for (let i = 0; i < Math.min(carsCount, 10); i++) elements.carsStrip.innerHTML += '🚗';
        if (carsCount > 10) elements.carsStrip.innerHTML += ` +${carsCount - 10}`;
        elements.carsCount.textContent = t('comparatorCarsCount', { carsCount });
        const depth = Math.round(strength * 10.2);
        const maxDepth = 500;
        const percent = Math.min(100, (depth / maxDepth) * 100);
        elements.seaBar.style.width = percent + '%';
        elements.seaDepth.textContent = t('comparatorSeaDepth', { depth });
    }

    function bindNewEvents() {
        if (elements.recommendBtn) elements.recommendBtn.addEventListener('click', recommendMix);
        if (elements.comparatorClassSelect) elements.comparatorClassSelect.addEventListener('change', updateComparator);
    }

    function initNewModules() {
        fillClassSelect();
        updateComparator();
        bindNewEvents();
    }

    // ===== ОБНОВЛЕНИЕ ЯЗЫКА =====
    function updateUILanguage() {
        elements.headerTitle.innerHTML = `${t('headerTitle')} <span>${t('headerSpan')}</span>`;
        elements.headerSubhead.textContent = t('headerSubhead');
        elements.gridHeaderH2.textContent = t('gridHeader');
        elements.gridHint.textContent = t('gridHint');
        elements.strengthLabel.textContent = t('strengthLabel');
        elements.strengthUnit.textContent = t('unit');
        elements.usageLabel.innerHTML = t('usageLabel');
        elements.footerText.textContent = '© ' + t('headerTitle') + ' · ' + t('headerSubhead').split('·')[0].trim();
        elements.compareToggleBtn.textContent = t('compareToggle');
        elements.compareTitle.textContent = t('compareTitle');
        if (elements.compareTestBtn) elements.compareTestBtn.innerHTML = t('compareBtn');
        elements.compareResetBtn.textContent = t('compareReset');
        elements.favoritesToggle.textContent = t('favorites');
        elements.applyLoadBtn.textContent = t('applyLoad');
        elements.loadInput.placeholder = t('loadTestPlaceholder');
        const stagesTitle = document.querySelector('.stages-title');
        if (stagesTitle) stagesTitle.innerHTML = t('stagesTitle');
        elements.sortSelect.options[0].text = t('sortClassAsc');
        elements.sortSelect.options[1].text = t('sortClassDesc');
        elements.sortSelect.options[2].text = t('sortStrengthAsc');
        elements.sortSelect.options[3].text = t('sortStrengthDesc');
        elements.filterSelect.options[0].text = t('filterAll');
        elements.filterSelect.options[1].text = t('filterFoundation');
        elements.filterSelect.options[2].text = t('filterWalls');
        elements.filterSelect.options[3].text = t('filterBridges');
        elements.filterSelect.options[4].text = t('filterHighrise');
        elements.filterSelect.options[5].text = t('filterSpecial');
        if (state.chart) { state.chart.options.plugins.title.text = t('chartTitle'); state.chart.update(); }
        updateTestButtonText();
        renderGrid();
        if (state.compareItems.length > 0) updateCompareUI();
        if (state.currentItem) updateStages(state.currentItem.strength);

        // Новые модули
        const mixTitle = document.querySelector('.mix-selector h3');
        if (mixTitle) mixTitle.innerHTML = t('mixSelectorTitle');
        const mixDesc = document.querySelector('.mix-selector > p');
        if (mixDesc) mixDesc.textContent = t('mixSelectorDesc');
        const constructionLabel = document.querySelector('.mix-step label[for="constructionType"]');
        if (constructionLabel) constructionLabel.innerHTML = t('constructionType');
        const loadLabel = document.querySelector('.mix-step label[for="loadValue"]');
        if (loadLabel) loadLabel.innerHTML = t('loadValue');
        const conditionsLabel = document.querySelector('.mix-step label[for="conditions"]');
        if (conditionsLabel) conditionsLabel.innerHTML = t('conditions');
        if (elements.constructionType) {
            elements.constructionType.options[0].text = t('constructionType_foundation');
            elements.constructionType.options[1].text = t('constructionType_column');
            elements.constructionType.options[2].text = t('constructionType_beam');
            elements.constructionType.options[3].text = t('constructionType_slab');
            elements.constructionType.options[4].text = t('constructionType_bridge');
        }
        if (elements.conditions) {
            elements.conditions.options[0].text = t('conditions_normal');
            elements.conditions.options[1].text = t('conditions_aggressive');
            elements.conditions.options[2].text = t('conditions_freeze');
        }
        if (elements.recommendBtn) elements.recommendBtn.innerHTML = t('recommendBtn');

        const comparatorTitle = document.querySelector('.comparator-module h3');
        if (comparatorTitle) comparatorTitle.innerHTML = t('comparatorTitle');
        const comparatorLabel = document.querySelector('.comparator-controls label');
        if (comparatorLabel) comparatorLabel.innerHTML = t('comparatorSelectLabel');
        const carsLabel = document.querySelector('#carsVisual span');
        if (carsLabel) carsLabel.innerHTML = t('comparatorCars');
        const seaLabel = document.querySelector('#seaVisual span');
        if (seaLabel) seaLabel.innerHTML = t('comparatorSea');

        fillClassSelect();
        updateComparator();

        document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === getLanguage()));
    }

    // ===== ПРИВЯЗКА СОБЫТИЙ =====
    function bindEvents() {
        elements.closeBtn.addEventListener('click', () => {
            elements.panel.style.display = 'none';
            stopAnimation();
            if (state.threeInitialized) { dispose3D(); state.threeInitialized = false; }
            if (typeof resetMapFilter !== 'undefined') resetMapFilter();
            // Также очищаем сцены сравнения
            disposeCompare3D(0);
            disposeCompare3D(1);
            compare3DInitialized = [false, false];
        });
        elements.testBtn.addEventListener('click', playDestruction);
        elements.progressSlider.addEventListener('input', (e) => {
            if (state.animationInterval) stopAnimation();
            loadFrame(parseFloat(e.target.value));
            elements.resultBlock.style.display = 'none';
            elements.compInfo.style.display = 'none';
        });
        elements.compareGroup.addEventListener('click', (e) => {
            const btn = e.target.closest('.comp-btn');
            if (btn) {
                document.querySelectorAll('.comp-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                showComparison(btn.dataset.type);
            }
        });
        elements.langRu.addEventListener('click', () => setLanguage('ru'));
        elements.langEn.addEventListener('click', () => setLanguage('en'));
        window.addEventListener('languagechange', updateUILanguage);
        elements.compareToggleBtn.addEventListener('click', () => {
            const isVisible = elements.comparePanel.style.display === 'block';
            elements.comparePanel.style.display = isVisible ? 'none' : 'block';
            elements.compareToggleBtn.classList.toggle('active', !isVisible);
            if (!isVisible) updateCompareUI();
        });
        elements.closeCompareBtn.addEventListener('click', () => {
            elements.comparePanel.style.display = 'none';
            elements.compareToggleBtn.classList.remove('active');
            if (state.compareAnimationInterval) {
                cancelAnimationFrame(state.compareAnimationInterval);
                state.compareAnimationInterval = null;
            }
   0         // Очищаем 3D сцены сравнения
            disposeCompare3D(0);
            disposeCompare3D(1);
            compare3DInitialized = [false, false];
        });
        elements.compareTestBtn.addEventListener('click', playCompareAnimation);
        elements.compareResetBtn.addEventListener('click', resetCompare);
        elements.favoritesToggle.addEventListener('click', toggleFavoritesFilter);
        elements.applyLoadBtn.addEventListener('click', applyLoad);
        elements.loadInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') applyLoad(); });
        elements.themeToggle.addEventListener('click', toggleTheme);
        elements.sortSelect.addEventListener('change', renderGrid);
        elements.filterSelect.addEventListener('change', renderGrid);
    }

    // ===== ИНИЦИАЛИЗАЦИЯ =====
    function init() {
        renderGrid();
        selectClass(concreteData[3]);
        bindEvents();
        updateUILanguage();
        initChart();
        document.body.classList.remove('light-theme');
        elements.themeToggle.textContent = '🌙';
        initNewModules();
    }
    init();
});