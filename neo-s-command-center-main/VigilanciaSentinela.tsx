import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Eye } from 'lucide-react';

const VigilanciaSentinela = () => {
  const [alertas, setAlertas] = useState([]);

  useEffect(() => {
    const fetchAlertas = async () => {
      const { data, error } = await supabase.from('vigilancia_sentinela').select('*').order('id', { ascending: false }).limit(3);
      if (data) {
        setAlertas(data);
      }
    };
    fetchAlertas();
  }, []);

  return (
    <div>
      {alertas.map((alerta) => (
        <div key={alerta.id} className={`hud-card ${alerta.relevancia > 0.8 ? 'cyan' : ''}`}> 
          <Eye size={20} />
          <span>{alerta.descricao}</span>
        </div>
      ))}
    </div>
  );
};

export default VigilanciaSentinela;