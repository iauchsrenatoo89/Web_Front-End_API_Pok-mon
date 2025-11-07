/*************************************************************************************************
 * Objetivo: Estudo de Caso para a disciplina de Desenvolvimento Web Front-End da UniFECAF
 * Data: 30/10/2025
 * Autor: Renato Soares Iauch
 * Versão: 1.0
 * Requisitos: fetch, criação dinâmica via createElement/appendChild, HTML/CSS/JS puros.
 ************************************************************************************************/
const API_BASE = 'https://pokeapi.co/api/v2/pokemon';
const cardsEl = document.getElementById('cards');
const cardTemplate = document.getElementById('cardTemplate');
const loadingEl = document.getElementById('loading');
const toastEl = document.getElementById('toast');

const btnLoadMore = document.getElementById('btnLoadMore');
const btnSearch = document.getElementById('btnSearch');
const btnClear = document.getElementById('btnClear');
const searchInput = document.getElementById('search');

let nextUrl = API_BASE + '?limit=20&offset=0';
let isLoading = false;

// loading
function setLoading(visible){
  loadingEl.hidden = !visible;
}

// toast
let toastTimeout;
function toast(msg, isError=false){
  toastEl.textContent = msg;
  toastEl.style.background = isError ? '#7f1d1d' : '#064e3b';
  toastEl.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(()=> toastEl.hidden = true, 2200);
}

// Elemento com classes
function el(tag, className){
  const e = document.createElement(tag);
  if(className) e.className = className;
  return e;
}

// Renderiza um card a partir do objeto detalhado do Pokémon (name, id...)
function renderCard(pokemon){
  const tpl = cardTemplate.content.cloneNode(true);
  const nameEl = tpl.querySelector('.name');
  const idEl = tpl.querySelector('.id');
  const imgEl = tpl.querySelector('.sprite');
  const typesEl = tpl.querySelector('.types');

  nameEl.textContent = pokemon.name;
  idEl.textContent = '#' + pokemon.id.toString().padStart(4,'0');
  imgEl.src = pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default;
  imgEl.alt = `Sprite de ${pokemon.name}`;
  typesEl.textContent = pokemon.types.map(t => t.type.name).join(' / ');

  cardsEl.appendChild(tpl);
}

// Busca lista paginada e para cada resultado, busca o detalhe do Pokémon
async function loadMore(){
  if(isLoading || !nextUrl) return;
  isLoading = true; setLoading(true);
  try{
    const listResp = await fetch(nextUrl);
    if(!listResp.ok) throw new Error('Falha ao buscar lista.');
    const listData = await listResp.json();
    nextUrl = listData.next;

    // Carregar detalhes em paralelo (mas com limite para não saturar)
    const chunk = listData.results || [];
    const promises = chunk.map(async item => {
      const res = await fetch(item.url);
      if(!res.ok) throw new Error('Erro ao buscar detalhe.');
      return res.json();
    });
    const details = await Promise.all(promises);
    details.forEach(renderCard);
  }catch(err){
    console.error(err);
    toast('Ocorreu um erro. Tente novamente.', true);
  }finally{
    isLoading = false; setLoading(false);
    if(!nextUrl){ btnLoadMore.disabled = true; btnLoadMore.textContent = 'Fim da lista'; }
  }
}

// Busca direta por nome ou ID
async function searchPokemon(query){
  const q = String(query).trim().toLowerCase();
  if(!q) return;
  cardsEl.innerHTML = '';
  btnLoadMore.disabled = true;
  setLoading(true);
  try{
    const url = `${API_BASE}/${q}`;
    const res = await fetch(url);
    if(!res.ok) throw new Error('Não encontrado');
    const data = await res.json();
    renderCard(data);
    toast('Resultado encontrado');
  }catch(err){
    toast('Pokémon não encontrado. Tente outro nome ou ID.', true);
  }finally{
    setLoading(false);
  }
}

// Handlers
btnLoadMore.addEventListener('click', loadMore);
btnSearch.addEventListener('click', () => searchPokemon(searchInput.value));
btnClear.addEventListener('click', () => {
  searchInput.value = '';
  cardsEl.innerHTML = '';
  nextUrl = API_BASE + '?limit=20&offset=0';
  btnLoadMore.disabled = false;
  btnLoadMore.textContent = 'Carregar mais';
  loadMore();
});
searchInput.addEventListener('keydown', (e)=>{
  if(e.key === 'Enter'){ searchPokemon(searchInput.value); }
});

// Primeira carga
loadMore();
