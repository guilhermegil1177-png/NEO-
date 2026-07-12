import React from 'react';

interface ProjetoFenixProps {
  // props
}

const ProjetoFenix: React.FC<ProjetoFenixProps> = () => {
  return (
    <div className="container mx-auto p-4 pt-6 md:p-6 lg:p-12 xl:p-24">
      <h1 className="text-3xl font-bold">Projeto Fénix</h1>
      <p className="text-lg">Meta: 150.000€</p>
      <p className="text-lg">Plano: 14 dias/mês</p>
      <p className="text-lg">Renda mensal: 1.250€</p>
    </div>
  );
};

export default ProjetoFenix;