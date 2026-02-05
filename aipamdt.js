// AIP AMDT Search - Vanilla JavaScript
// Query service for AMDT amendments

const queryServiceUrl = 'https://servais.enaire.es/insignias/rest/services/AIP/AMDTS_v1/MapServer/1/query';
let retryCount = 0;
const maxRetries = 1;

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', initializeSearch);

function initializeSearch() {
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');

  // Search on button click
  searchBtn.addEventListener('click', performSearch);

  // Search on Enter key
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      performSearch();
    }
  });
}

function performSearch() {
  const searchInput = document.getElementById('searchInput');
  const searchValue = searchInput.value.trim();

  if (!searchValue) {
    alert('Por favor, introduzca un texto para buscar');
    return;
  }

  retryCount = 0;
  executeSearch(searchValue);
}

function executeSearch(searchValue) {
  const buscandoTXT = document.getElementById('buscandoTXT');
  const buscarBox = document.getElementById('buscarBox');
  const resultados = document.getElementById('resultados');

  // Show loading message
  buscandoTXT.classList.remove('oculto');
  buscarBox.classList.add('oculto');
  resultados.innerHTML = '';

  // Build query parameters
  const params = new URLSearchParams({
    where: `Cambio_UCASE like '%${searchValue.toUpperCase()}%'`,
    outFields: 'CAMBIO,AMDT',
    returnGeometry: 'false',
    f: 'json'
  });

  // Execute query
  fetch(`${queryServiceUrl}?${params}`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json'
    }
  })
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(data => {
      handleSearchResults(data, searchValue);
    })
    .catch(error => {
      console.error('Search error:', error);
      handleSearchError(searchValue);
    });
}

function handleSearchResults(data, searchValue) {
  const buscandoTXT = document.getElementById('buscandoTXT');
  const buscarBox = document.getElementById('buscarBox');
  const resultados = document.getElementById('resultados');
  const searchInput = document.getElementById('searchInput');

  // Hide loading message
  buscandoTXT.classList.add('oculto');
  buscarBox.classList.remove('oculto');

  // Check for errors in response
  if (data.error) {
    resultados.innerHTML = `Error: ${data.error.message}`;
    return;
  }

  // Check if features exist
  if (!data.features || data.features.length === 0) {
    resultados.innerHTML = 'Sin Resultados';
  } else {
    // Add search header
    const headerDiv = document.createElement('div');
    headerDiv.className = 'recuerdoBusqueda';
    headerDiv.textContent = `Resultados para '${searchValue}':`;
    resultados.appendChild(headerDiv);

    // Collect all unique years and count results per year
    const yearCounts = {};
    data.features.reverse().forEach(feature => {
      const yearMatch = feature.attributes.AMDT.match(/(\d{4})/);
      if (yearMatch) {
        const year = yearMatch[1];
        yearCounts[year] = (yearCounts[year] || 0) + 1;
      }
    });
    
    const years = Object.keys(yearCounts).reverse();

    // Add year navigation if multiple years
    if (years.length > 1) {
      const navDiv = document.createElement('div');
      navDiv.className = 'yearNavigation';
      navDiv.innerHTML = '<span class="navLabel">Ir a año:</span> ';
      
      years.forEach((year, index) => {
        const link = document.createElement('a');
        link.href = `#year${year}`;
        link.className = 'yearLink';
        link.innerHTML = `${year} <span class="yearCount">(${yearCounts[year]})</span>`;
        navDiv.appendChild(link);
        
        if (index < years.length - 1) {
          navDiv.appendChild(document.createTextNode(' • '));
        }
      });
      
      resultados.appendChild(navDiv);
    }

    // Add each result (reversed order) with year separators
    let currentYear = null;
    data.features.forEach(feature => {
      const attrs = feature.attributes;
      
      // Extract year from AMDT (first 4 digits)
      const yearMatch = attrs.AMDT.match(/(\d{4})/);
      const year = yearMatch ? yearMatch[1] : null;
      
      // Add year separator if year changes
      if (year && year !== currentYear) {
        const yearDiv = document.createElement('div');
        yearDiv.className = 'yearSeparator';
        yearDiv.id = `year${year}`;
        yearDiv.textContent = `━━━ ${year} ━━━`;
        resultados.appendChild(yearDiv);
        currentYear = year;
      }
      
      const resultDiv = document.createElement('div');
      resultDiv.className = 'resultado';

      // Format AMDT text
      let amdtText = attrs.AMDT;
      if (amdtText.charAt(0) === 'A') {
        amdtText = 'AIRAC ' + amdtText.substring(2);
      } else {
        amdtText = 'REGULAR  ' + amdtText;
      }

      // Create AMDT link
      const amdtDiv = document.createElement('div');
      amdtDiv.className = 'resultadoAMDT';
	  amdtDiv.textContent = "AMDT " + attrs.AMDT.replace("A_", "AIRAC ").replace("_","/");
      

      // Create change description div with highlighted search terms
      const cambioDiv = document.createElement('div');
      cambioDiv.className = 'resultadoCambio';
      cambioDiv.innerHTML = highlightSearchTerms(attrs.Cambio, searchValue);

      resultDiv.appendChild(amdtDiv);
      resultDiv.appendChild(cambioDiv);
      resultados.appendChild(resultDiv);
    });
  }

  // Clear input and update placeholder
  searchInput.value = '';
  searchInput.placeholder = 'Introduzca texto para siguiente busqueda';
}

function highlightSearchTerms(text, searchValue) {
  if (!searchValue || !text) return text;
  
  // Create regex to find search terms (case insensitive)
  const regex = new RegExp(`(${searchValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  
  // Replace matches with highlighted spans
  return text.replace(regex, '<mark class="highlight">$1</mark>');
}

function handleSearchError(searchValue) {
  const buscandoTXT = document.getElementById('buscandoTXT');
  const buscarBox = document.getElementById('buscarBox');
  const resultados = document.getElementById('resultados');

  // Hide loading message
  buscandoTXT.classList.add('oculto');
  buscarBox.classList.remove('oculto');

  // Retry logic
  if (retryCount < maxRetries) {
    retryCount++;
    console.log(`Retrying search... (attempt ${retryCount})`);
    executeSearch(searchValue);
  } else {
    resultados.innerHTML = 'Error buscando. Por favor, intente más tarde.';
  }
}

//PROGRAMA

function toDate(strValor) {  // strValor en formato dd/mm/yyyy
    var from = strValor.split("-");
    return new Date(from[2], from[1] - 1, from[0]);
}

function SortAIPcdByWef(a, b){   // ordenas las enmiendas, las mas nueva primero
  return ((a.wef < b.wef) ? 1 : ((a.wef > b.wef) ? -1 : 0));
}

function SortFECHAPUB(a, b){   // ordenas las enmiendas, las mas nueva la ultima
  return ((a > b) ? 1 : ((a < b) ? -1 : 0));
}

function SortAIPcdByWef(a, b){   // ordenas las enmiendas, las mas nueva primero
  return ((a.wef < b.wef) ? 1 : ((a.wef > b.wef) ? -1 : 0));
}

function SortFECHAPUB(a, b){   // ordenas las enmiendas, las mas nueva la ultima
  return ((a > b) ? 1 : ((a < b) ? -1 : 0));
}


