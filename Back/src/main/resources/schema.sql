ALTER TABLE eventos ADD COLUMN IF NOT EXISTS imagen_id VARCHAR(255);
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS rating DECIMAL(3,2) DEFAULT 0;
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS cantidad_resenas INT DEFAULT 0;
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS asientos_numerados BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE ventas ADD COLUMN IF NOT EXISTS asientos_csv VARCHAR(2000);
UPDATE eventos SET cantidad_resenas = 0 WHERE cantidad_resenas IS NULL;
-- La imagen original de Noche de Rock Total ya no existe en Unsplash
UPDATE eventos SET imagen_id = '1501386761578-eac5c94b800a' WHERE imagen_id = '1540039155149-0d7908b85935';
