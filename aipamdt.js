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

    // Add each result
    data.features.forEach(feature => {
      const attrs = feature.attributes;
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
      

      // Create change description div
      const cambioDiv = document.createElement('div');
      cambioDiv.className = 'resultadoCambio';
      cambioDiv.textContent = attrs.Cambio;

      resultDiv.appendChild(amdtDiv);
      resultDiv.appendChild(cambioDiv);
      resultados.appendChild(resultDiv);
    });
  }

  // Clear input and update placeholder
  searchInput.value = '';
  searchInput.placeholder = 'Introduzca texto para siguiente busqueda';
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


