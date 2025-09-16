document.addEventListener('DOMContentLoaded', function() {
    // Elementos do DOM
    const form = document.getElementById('mudancaForm');
    const calcularBtn = document.getElementById('calcularBtn');
    const popup = document.getElementById('popupResultado');
    const closePopup = document.getElementById('closePopup');
    const valorTotalEl = document.getElementById('valorTotal');
    const distanciaInfo = document.getElementById('distanciaInfo');
    const tamanhoInfo = document.getElementById('tamanhoInfo');
    const ajudantesInfo = document.getElementById('ajudantesInfo');
    const dataInfo = document.getElementById('dataInfo');
    const custoDistanciaInfo = document.getElementById('custoDistanciaInfo');
    const checkboxAjudantes = document.getElementById('ajudantes');
    const quantidadeContainer = document.getElementById('quantidadeAjudantesContainer');
    const apiKeyInput = document.getElementById('api-key');
    const loadingElement = document.getElementById('loading');
    
    // Mostrar/ocultar quantidade de ajudantes
    checkboxAjudantes.addEventListener('change', function() {
        if (this.checked) {
            quantidadeContainer.style.display = 'block';
        } else {
            quantidadeContainer.style.display = 'none';
        }
    });
    
    // Fechar pop-up
    closePopup.addEventListener('click', function() {
        popup.style.display = 'none';
    });
    
    // Fechar pop-up ao clicar fora dele
    window.addEventListener('click', function(event) {
        if (event.target === popup) {
            popup.style.display = 'none';
        }
    });
    
    // Calcular valor ao clicar no botão
    calcularBtn.addEventListener('click', function() {
        // Validar formulário
        if (!form.checkValidity()) {
            alert('Por favor, preencha todos os campos obrigatórios.');
            return;
        }
        
        // Verificar se a chave API foi fornecida
        const apiKey = apiKeyInput.value.trim();
        if (!apiKey) {
            alert('Por favor, insira uma chave API do Google Maps para calcular a distância.');
            return;
        }
        
        // Obter valores do formulário
        const origem = document.getElementById('origem').value;
        const destino = document.getElementById('destino').value;
        const data = document.getElementById('data').value;
        const tamanho = document.getElementById('tamanho').value;
        const precisaAjudantes = document.getElementById('ajudantes').checked;
        const quantidadeAjudantes = precisaAjudantes ? 
            parseInt(document.getElementById('quantidadeAjudantes').value) : 0;
        
        // Mostrar loading
        loadingElement.style.display = 'block';
        calcularBtn.disabled = true;
        
        // Calcular distância usando a API do Google Maps
        calcularDistancia(apiKey, origem, destino)
            .then(distancia => {
                // Esconder loading
                loadingElement.style.display = 'none';
                calcularBtn.disabled = false;
                
                // Calcular preço base baseado no tamanho
                let precoBase = 0;
                let tamanhoTexto = '';
                switch(tamanho) {
                    case 'pequena':
                        precoBase = 200;
                        tamanhoTexto = 'Pequena';
                        break;
                    case 'media':
                        precoBase = 350;
                        tamanhoTexto = 'Média';
                        break;
                    case 'grande':
                        precoBase = 550;
                        tamanhoTexto = 'Grande';
                        break;
                    case 'extra':
                        precoBase = 800;
                        tamanhoTexto = 'Extra Grande';
                        break;
                }
                
                // Calcular custo por distância (R$ 2,50 por km)
                const custoDistancia = distancia * 2.5;
                
                // Calcular custo de ajudantes (R$ 100 por ajudante)
                const custoAjudantes = quantidadeAjudantes * 100;
                
                // Calcular valor total
                const valorTotal = precoBase + custoDistancia + custoAjudantes;
                
                // Formatar data para exibição
                const dataFormatada = data ? new Date(data).toLocaleDateString('pt-BR') : 'Não selecionada';
                
                // Atualizar pop-up com os resultados
                valorTotalEl.textContent = `R$ ${valorTotal.toFixed(2)}`;
                distanciaInfo.textContent = `${distancia} km`;
                tamanhoInfo.textContent = `${tamanhoTexto} (R$ ${precoBase.toFixed(2)})`;
                ajudantesInfo.textContent = `${quantidadeAjudantes} (R$ ${custoAjudantes.toFixed(2)})`;
                dataInfo.textContent = dataFormatada;
                custoDistanciaInfo.textContent = `R$ ${custoDistancia.toFixed(2)} (${distancia} km × R$ 2,50)`;
                
                // Mostrar pop-up
                popup.style.display = 'flex';
            })
            .catch(error => {
                // Esconder loading
                loadingElement.style.display = 'none';
                calcularBtn.disabled = false;
                
                console.error('Erro ao calcular distância:', error);
                alert('Erro ao calcular a distância. Verifique os endereços e a chave API.');
            });
    });
    
    // Função para calcular distância usando a API do Google Maps
    function calcularDistancia(apiKey, origem, destino) {
        return new Promise((resolve, reject) => {
            // Verificar se a API do Google Maps já foi carregada
            if (typeof google === 'undefined' || !google.maps) {
                // Carregar a API do Google Maps dinamicamente
                const script = document.createElement('script');
                script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
                script.async = true;
                script.defer = true;
                document.head.appendChild(script);
                
                script.onload = () => {
                    initDistanceService(apiKey, origem, destino, resolve, reject);
                };
                
                script.onerror = () => {
                    reject('Falha ao carregar a API do Google Maps');
                };
            } else {
                initDistanceService(apiKey, origem, destino, resolve, reject);
            }
        });
    }
    
    function initDistanceService(apiKey, origem, destino, resolve, reject) {
        try {
            // Usar o serviço de distância da API do Google Maps
            const service = new google.maps.DistanceMatrixService();
            
            service.getDistanceMatrix({
                origins: [origem],
                destinations: [destino],
                travelMode: 'DRIVING',
                unitSystem: google.maps.UnitSystem.METRIC,
            }, (response, status) => {
                if (status === 'OK') {
                    const distancia = response.rows[0].elements[0].distance.value / 1000; // Converter para km
                    resolve(distancia.toFixed(1));
                } else {
                    reject(`Erro no cálculo de distância: ${status}`);
                }
            });
        } catch (error) {
            reject(error);
        }
    }
    
    // Configurar data mínima como hoje
    const dataInput = document.getElementById('data');
    const hoje = new Date();
    const ano = hoje.getFullYear();
    let mes = hoje.getMonth() + 1;
    let dia = hoje.getDate();
    
    // Formatar para YYYY-MM-DD
    if (mes < 10) mes = '0' + mes;
    if (dia < 10) dia = '0' + dia;
    
    dataInput.min = `${ano}-${mes}-${dia}`;
});